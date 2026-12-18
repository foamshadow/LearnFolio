import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { commands } from '../herdr-review.mjs'
import { openStore } from '../lib/review-store.mjs'
import { poolPlan } from '../lib/review-seats.mjs'
import { snapshot, checkCommit, checkComment, reviewerKey } from '../lib/review-snapshot.mjs'

const reviewer = 'Pi:glm-5.4'
const name = 'rv-pi-01'
const target = { pane: 'w:p1', terminal: 't1' }
function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'lf-review-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}

function fixture(t) {
  const dir = sandbox(t)
  const socket = join(dir, 'server.sock')
  writeFileSync(socket, '')
  const store = openStore(socket, join(dir, 'claims'))
  t.after(() => store.close())
  const a = {
    name,
    label: name,
    workspace_id: 'w',
    pane_id: 'w:p1',
    tab_id: 'pool',
    agent: 'pi',
    terminal_id: 't1',
    interactive_ready: true,
    agent_status: 'idle',
    agent_session: { value: 'abc' },
  }
  const author = {
    cwd: process.cwd(),
    workspace_id: 'w',
    pane_id: 'w:p2',
    terminal_id: 't2',
    tab_id: 'author',
  }
  const state = {
    a,
    author,
    caller: author,
    delivered: [],
    snapshot: { parent: 'base', tree: 'index' },
    store,
    panes: [a],
  }
  let checks = 0
  function fake(cmd, op, id, text) {
    switch (cmd + ' ' + op) {
      case 'workspace list':
        return {
          workspaces: state.workspaces ?? [
            { workspace_id: 'w', label: 'Rust', pane_count: state.panes.length },
          ],
        }
      case 'agent list':
        return { agents: state.panes.filter((p) => p.agent) }
      case 'pane current':
        assert.equal(id, '--current')
        if (!state.caller) throw Error('pane_not_found')
        state.onCurrent?.()
        return { pane: { ...state.caller } }
      case 'pane get':
        if (id === author.pane_id) {
          state.onAuthor?.()
          return { pane: { ...author } }
        }
        return { pane: a }
      case 'agent get':
        if (++checks === 2) state.beforeSend?.()
        return { agent: a }
      case 'tab get':
        return { tab: { label: id === 'pool' ? 'review-pool-01' : 'author', workspace_id: 'w' } }
      case 'pane list':
        state.onInspect?.()
        return { panes: state.panes }
      case 'pane process-info':
        return { process_info: { foreground_process_group_id: state.pid ?? process.pid } }
      case 'agent prompt':
        assert.equal(id, a.pane_id)
        assert.equal(store.list()[0].phase, 'sending')
        state.delivered.push(text)
        if (state.timeout) throw Error('timed out')
        return {}
      default:
        throw Error('unexpected call')
    }
  }
  state.exec = commands(store, fake, {
    snapshot: () => {
      if (state.unreadable) throw Error('unreadable')
      return state.snapshot
    },
    checkComment,
  })
  state.send = () => state.exec('send', 'shared', name, reviewer, 'commit')
  return state
}

test('foreign or unknown author directory blocks new, bind and dispatch before side effects', (t) => {
  const f = fixture(t)
  f.author.foreground_cwd = sandbox(t)
  for (const act of [
    () => f.exec('new', 'shared', name),
    () => f.exec('new', 'private', name),
    () => f.exec('bind', name),
    f.send,
  ]) {
    assert.throws(act, /workspace mismatch: Rust .*pane=w:p2/)
  }
  delete f.author.cwd
  delete f.author.foreground_cwd
  assert.throws(f.send, /workspace mismatch/)
  assert.deepEqual(f.store.list(), [])
  assert.deepEqual(f.delivered, [])
})

test('author moving before delivery cancels the reservation', (t) => {
  const f = fixture(t)
  let reads = 0
  f.onCurrent = () => {
    if (++reads === 2) f.author.tab_id = 'changed'
  }
  assert.throws(f.send, /author moved/)
  assert.deepEqual(f.store.list(), [])
  assert.deepEqual(f.delivered, [])
})

test('a lost root cannot silently reset locks, a changed claim cannot be released', (t) => {
  const dir = sandbox(t)
  const socket = join(dir, 'server.sock')
  writeFileSync(socket, '')
  const claims = join(dir, 'old')
  openStore(socket, claims).close()
  rmSync(claims, { recursive: true })
  assert.throws(() => openStore(socket, join(dir, 'new')), /restore the original/)
  const f = fixture(t)
  const { id } = f.send()
  f.onInspect = () =>
    f.store.update(id, (row) => {
      row.phase = 'acknowledged'
    })
  assert.throws(() => f.exec('cleanup', id, '--confirmed-stopped'), /claim changed/)
  assert.equal(f.store.get(id).active, true)
  f.onInspect = undefined
  f.a.name = 'rv-pi-99'
  assert.throws(() => f.exec('release', id, '--confirmed-stopped'), /cleanup confirmation/)
  f.a.name = name
  const { cleanup } = f.exec('cleanup', id, '--confirmed-stopped')
  f.exec('release', id, '--cleaned', cleanup.token)
  assert.equal(f.store.get(id).active, false)
})

test('pool tabs fill in order, separate from private and legacy', (t) => {
  const full = { tab_id: 'a', label: 'review-pool-01', pane_count: 4 }
  assert.deepEqual(poolPlan([full, { label: 'review-pool-X', pane_count: 1 }]), {
    label: 'review-pool-02',
  })
  assert.deepEqual(
    poolPlan([full, { ...full, pane_count: 2, tab_id: 'b', label: 'review-pool-02' }]),
    { tab: 'b' },
  )
  const f = fixture(t)
  assert.throws(() => f.exec('send', 'shared', 'rv2', reviewer, 'commit'), /legacy/)
  assert.throws(() => f.exec('send', 'private', name, reviewer, 'commit'), /author tab/)
  f.a.tab_id = 'author'
  assert.throws(f.send, /shared/)
  assert.throws(() => f.exec('send', 'private', name, reviewer, 'commit'), /bound/)
  f.exec('bind', name)
  f.exec('send', 'private', name, reviewer, 'commit')
  f.author.terminal_id = 'another'
  assert.throws(() => f.exec('send', 'private', name, reviewer, 'commit'), /bound/)
  f.a.workspace_id = 'other'
  assert.throws(f.send, /workspace/)
})

test('two dispatchers in separate directories, one durable claim per server', async (t) => {
  const root = sandbox(t),
    claims = join(root, 'claims'),
    socket = join(root, 'server.sock')
  writeFileSync(socket, '')
  assert.throws(() => openStore(socket), /ENOENT/)
  assert.throws(() => openStore(socket, 'relative'), /absolute/)
  const store = openStore(socket, claims)
  t.after(() => store.close())
  assert.throws(() => openStore(socket, join(root, 'split')), /EEXIST/)
  const module = new URL('../lib/review-store.mjs', import.meta.url).href
  const results = await Promise.all(
    ['a', 'b'].map(async (id) => {
      const cwd = join(root, id)
      mkdirSync(cwd)
      const child = spawn(
        process.execPath,
        [
          '--input-type=module',
          '-e',
          `
      import {openStore} from '${module}'
      const store=openStore(${JSON.stringify(socket)})
      try { store.reserve({id:'${id}',target:${JSON.stringify(target)},active:true}) }
      catch(e){if(e.message!=='seat already claimed')throw e;process.exitCode=2}
    `,
        ],
        { cwd, stdio: 'inherit' },
      )
      return (await once(child, 'exit'))[0]
    }),
  )
  assert.deepEqual(results.sort(), [0, 2])
  assert.equal(store.list().length, 1)
  for (const change of [{ pane: 'other:p1' }, { terminal: 'other' }]) {
    assert.throws(
      () => store.reserve({ id: 'next', target: { ...target, ...change }, active: true }),
      /claimed/,
    )
  }
})

test('failed preflight frees claim, uncertain delivery survives author exit and move', (t) => {
  const f = fixture(t)
  f.beforeSend = () => {
    f.a.agent_status = 'working'
  }
  assert.throws(f.send, /not ready/)
  assert.equal(f.store.list().length, 0)
  f.a.agent_status = 'idle'
  f.timeout = true
  assert.throws(f.send, /unknown/)
  const [{ id }] = f.store.list()
  assert.throws(f.send, /claimed/)
  assert.equal(f.delivered.length, 1)
  f.caller = { ...f.author, terminal_id: 'recovery' }
  assert.throws(() => f.exec('release', id, '--cleaned', 'invalid'), /uncertain/)
  f.a.pane_id = 'moved:p1'
  f.a.agent_session.value = 'replacement'
  assert.throws(() => f.exec('release', id, '--confirmed-stopped'), /changed/)
  f.a.agent_session.value = 'abc'
  f.panes = []
  assert.throws(() => f.exec('release', id, '--confirmed-stopped'), /still exists/)
  f.panes = [f.a]
  assert.throws(() => f.exec('release', id, '--confirmed-stopped'), /cleanup confirmation/)
  f.a.name = name
  const { cleanup } = f.exec('cleanup', id, '--confirmed-stopped')
  f.exec('release', id, '--cleaned', cleanup.token)
  assert.equal(f.store.list().length, 0)
})

test('ACK and receipt bound to reviewer, late results and old release cannot affect retry', (t) => {
  const f = fixture(t)
  const { id, expected } = f.send()
  assert.match(f.delivered[0], new RegExp(id))
  assert.ok(f.delivered[0].includes(f.author.pane_id))
  assert.throws(() => f.exec('ack', id), /identity/)
  f.caller = f.a
  const finish = () => f.exec('finish', id, reviewer, 'PASS', 'no findings')
  assert.throws(finish, /phase/)
  assert.deepEqual(f.exec('ack', id).ack.actual, expected)
  assert.throws(() => f.exec('ack', id), /phase/)
  assert.throws(() => f.exec('finish', id, 'Pi:unknown', 'PASS', 'x'), /invalid/)
  assert.throws(() => reviewerKey('Pi:unknown', name), /unregistered/)
  f.a.agent_status = 'working'
  assert.equal(finish().result.verdict, 'PASS')
  assert.throws(() => f.exec('release', id, '--cleaned', 'invalid'), /busy/)
  f.a.agent_status = 'done'
  f.caller = f.author
  assert.throws(() => f.exec('release', id, '--cleaned', 'invalid'), /cleanup confirmation/)
  const { cleanup } = f.exec('cleanup', id)
  f.exec('release', id, '--cleaned', cleanup.token)
  assert.deepEqual(f.exec('verify', id).actual, expected)
  const next = f.send()
  assert.notEqual(next.id, id)
  assert.throws(() => f.exec('release', id, '--cleaned', 'invalid'), /released/)
  f.caller = f.a
  assert.throws(finish, /ended/)
  assert.deepEqual(
    f.store.list().map((r) => r.id),
    [next.id],
  )
})

test('drift or unreadable material terminates the request', (t) => {
  for (const key of ['parent', 'tree', 'unreadable']) {
    const f = fixture(t)
    const { id } = f.send()
    f.caller = f.a
    f.exec('ack', id)
    if (key === 'unreadable') f.unreadable = true
    else f.snapshot[key] = 'changed'
    assert.throws(() => f.exec('check', id), /drift|unreadable/)
    assert.equal(f.store.get(id).result.verdict, 'ABORTED')
    assert.throws(() => f.exec('finish', id, reviewer, 'PASS', 'ok'), /ended/)
    assert.throws(() => f.exec('verify', id), /no passing/)
  }
})

test('real Git parent, staged tree and hook rewrite', (t) => {
  const cwd = sandbox(t)
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  git('init', '-q')
  git('config', 'user.name', 'fixture')
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'commit.gpgSign', 'false')
  git('config', 'core.hooksPath', cwd)
  git('commit', '--allow-empty', '-qm', 'base')
  const object = { kind: 'commit', cwd }
  assert.throws(() => snapshot(object), /empty/)
  for (const hook of [false, true]) {
    writeFileSync(join(cwd, 'file'), String(hook))
    git('add', 'file')
    const r = { object, expected: snapshot(object), reviewer }
    if (hook)
      writeFileSync(join(cwd, 'pre-commit'), '#!/bin/sh\necho hook >>file\ngit add file\n', {
        mode: 0o700,
      })
    git('commit', '-qm', 'test', '-m', 'Assisted-by: Codex:gpt-6.3-astra\nReviewed-by: ' + reviewer)
    const sha = git('rev-parse', 'HEAD')
    if (hook) assert.throws(() => checkCommit(r, sha), /STOP PUSH/)
    else assert.equal(checkCommit(r, sha).tree, r.expected.tree)
  }
})

test('PR hash preserves trailing newline and a receipt must match the posted review', (t) => {
  const dir = sandbox(t)
  const path = process.env.PATH
  t.after(() => {
    process.env.PATH = path
  })
  process.env.PATH = dir + ':' + path
  const gh = (body) =>
    writeFileSync(join(dir, 'gh'), "#!/bin/sh\ncat <<'EOF'\n" + JSON.stringify(body) + '\nEOF\n', {
      mode: 0o700,
    })
  const f = fixture(t)
  const headRefOid = 'a'.repeat(40)
  const pr = { headRefOid, title: 'title', body: 'body\n', state: 'OPEN' }
  const object = { kind: 'pr', repo: 'owner/repo', number: '7' }
  gh(pr)
  const expected = snapshot(object)
  gh({ ...pr, body: 'body' })
  assert.notEqual(snapshot(object).hash, expected.hash)
  gh({ ...pr, headRefOid: 'b'.repeat(40) })
  assert.notEqual(snapshot(object).head, expected.head)
  const url = 'https://github.com/owner/repo/pull/7#issuecomment-123'
  const lines = [
    'REVIEW: PASS',
    'target ' + expected.head,
    'body-sha256: ' + expected.hash,
    'request test',
    'Reviewer: ' + reviewer,
  ]
  const r = { id: 'test', object, expected, reviewer }
  gh({ html_url: url, body: lines.join('\n') })
  checkComment(r, 'PASS', url)
  assert.throws(() => checkComment(r, 'BLOCKED', url), /mismatch/)
  assert.throws(() => checkComment({ ...r, id: 'other' }, 'PASS', url), /mismatch/)
  assert.throws(() => checkComment(r, 'PASS', url.replace('/7#', '/8#')), /link/)
  gh({ html_url: url, body: lines.join('\n').replace('target ', '- target ') })
  assert.throws(() => checkComment(r, 'PASS', url), /mismatch/)
  f.snapshot = expected
  // Use an independent fake for the raw gh --jq repo response.
  writeFileSync(join(dir, 'gh'), '#!/bin/sh\necho owner/repo\n')
  const { id } = f.exec('send', 'shared', name, reviewer, 'pr', '7')
  f.caller = f.a
  f.exec('ack', id)
  f.snapshot = { ...expected, hash: 'changed' }
  assert.throws(() => f.exec('check', id), /drift/)
  assert.equal(f.store.get(id).result.verdict, 'ABORTED')
})

test('creation follows the caller or an explicit project pane, independent of focus', (t) => {
  const f = fixture(t)
  const author = {
    ...f.author,
    workspace_id: 'project',
    tab_id: 'project:t1',
    pane_id: 'project:p1',
    terminal_id: 'project-author',
  }
  const active = { ...f.author }
  const effects = []
  let change = false
  const exec = commands(f.store, (cmd, op, id, value) => {
    switch (cmd + ' ' + op) {
      case 'pane current':
        return { pane: { ...active } }
      case 'pane get':
        return { pane: { ...author } }
      case 'workspace list':
        return { workspaces: [] }
      case 'agent list':
        return { agents: [] }
      case 'pane list':
        return { panes: [] }
      case 'tab get':
        if (change) author.terminal_id = 'replaced'
        return {
          tab: {
            workspace_id: id === 'author' ? 'w' : 'project',
            label: id === 'project:t9' ? 'review-pool-01' : 'author',
          },
        }
      case 'pane layout':
        return { layout: { panes: [{ pane_id: value, rect: { width: 160, height: 40 } }] } }
      case 'pane split': {
        effects.push(id)
        const src = id === author.pane_id ? author : active
        return { pane: { ...src, pane_id: id + 'x', terminal_id: id + 'term' } }
      }
      case 'pane rename':
        return {}
      case 'tab list':
        assert.equal(value, 'project')
        return { tabs: [] }
      case 'tab create':
        effects.push(value)
        return {
          root_pane: {
            workspace_id: value,
            tab_id: 'project:t9',
            pane_id: 'project:p9',
            terminal_id: 'pool-term',
          },
        }
      default:
        throw Error(cmd + ' ' + op)
    }
  })
  const args = ['--author-pane', 'project:p1']
  assert.equal(exec('new', 'private', name).workspace, 'w')
  active.cwd = sandbox(t)
  assert.throws(() => exec('new', 'private', name), /workspace mismatch/)
  assert.equal(exec('new', 'private', 'rv-pi-02', ...args).tab, author.tab_id)
  assert.equal(f.store.owner('project:p1term'), author.terminal_id)
  assert.equal(exec('new', 'shared', 'rv-pi-03', ...args).workspace, 'project')
  assert.equal(f.store.owner('pool-term'), undefined)
  assert.throws(() => exec('bind', name, ...args, ...args), /node scripts/)
  assert.throws(() => exec('ack', 'id', ...args), /node scripts/)
  assert.throws(() => exec('new', 'private', name, '--author-pane'), /usage|node scripts/)
  change = true
  assert.throws(() => exec('new', 'private', name, ...args), /author moved/)
  author.cwd = active.cwd
  assert.throws(() => exec('new', 'shared', name, ...args), /workspace mismatch/)
  assert.deepEqual(effects, ['w:p2', 'project:p1', 'project'])
})

function completed(f) {
  const r = f.send()
  f.caller = f.a
  f.exec('ack', r.id)
  f.exec('finish', r.id, reviewer, 'BLOCKED', 'revise')
  f.caller = f.author
  return r.id
}

test('repeat transfers exclusive ownership, preserving the old round on failure', (t) => {
  const f = fixture(t)
  const id = completed(f)
  const repeat = () => f.exec('repeat', id, 'commit')
  f.caller = { ...f.author, terminal_id: 'stranger' }
  assert.throws(repeat, /same author/)
  assert.throws(() => f.exec('cleanup', id), /original author/)
  f.caller = f.author
  f.snapshot.tree = 'revised'
  const original = f.store.reserve
  f.store.reserve = () => {
    throw Error('insert failed')
  }
  assert.throws(repeat, /insert failed/)
  f.store.reserve = original
  assert.throws(f.send, /claimed/)
  const next = repeat()
  assert.equal(next.previous, id)
  assert.equal(next.expected.tree, 'revised')
  assert.equal(f.store.get(id).next, next.id)
  assert.equal(f.store.get(id).expected.tree, 'index')
  assert.deepEqual(
    f.store.list().map((r) => r.id),
    [next.id],
  )
  assert.throws(repeat, /not ready/)
  assert.throws(() => f.exec('release', id, '--confirmed-stopped'), /released/)
  assert.throws(f.send, /claimed/)
})

test('cleanup requires a fresh attestation, same reviewer, operator and idle label', (t) => {
  const f = fixture(t)
  const id = completed(f)
  const token = f.exec('cleanup', id).cleanup.token
  const release = () => f.exec('release', id, '--cleaned', token)
  assert.throws(() => f.exec('cleanup', id), /unavailable/)
  assert.throws(() => f.exec('repeat', id, 'commit'), /not ready/)
  assert.throws(() => f.exec('release', id, '--confirmed-stopped'), /confirmation/)
  assert.throws(() => f.exec('release', id, '--cleaned', 'old'), /confirmation/)
  f.a.label = 'busy'
  assert.throws(release, /label/)
  f.a.label = name
  f.a.agent_status = 'working'
  assert.throws(release, /busy/)
  f.a.agent_status = 'idle'
  f.a.agent_session.value = 'other'
  assert.throws(release, /changed/)
  f.a.agent_session.value = 'abc'
  assert.throws(f.send, /claimed/)
  f.caller = { ...f.author, terminal_id: 'recovery' }
  assert.throws(release, /operator/)
  const recovered = f.exec('cleanup', id, '--confirmed-stopped')
  assert.throws(release, /confirmation/)
  f.exec('release', id, '--cleaned', recovered.cleanup.token)
  assert.throws(release, /released/)
  assert.ok(f.send().active)
})

test('uncertain delivery retains the replacement claim and rejects late replies during cleanup', (t) => {
  const f = fixture(t)
  const id = completed(f)
  f.timeout = true
  assert.throws(() => f.exec('repeat', id, 'commit'), /delivery unknown/)
  const [next] = f.store.list()
  assert.equal(next.previous, id)
  assert.throws(() => f.exec('cleanup', next.id), /uncertain/)
  f.exec('cleanup', next.id, '--confirmed-stopped')
  f.caller = f.a
  assert.throws(() => f.exec('ack', next.id), /ended/)
  assert.throws(() => f.exec('abort', next.id, 'late'), /ended/)
})

test('Pi without a session ID survives the SQLite JSON round trip', (t) => {
  const f = fixture(t)
  delete f.a.agent_session
  const id = completed(f)
  assert.equal(f.exec('repeat', id, 'commit').target.session, null)
})

test('confirmed new session is recorded separately from compaction', (t) => {
  const f = fixture(t)
  const id = completed(f)
  const { cleanup } = f.exec('cleanup', id)
  assert.throws(() => f.exec('release', id, '--new-session', 'stale'), /confirmation/)
  const released = f.exec('release', id, '--new-session', cleanup.token)
  assert.equal(released.cleanup.method, 'new-session')
  assert.equal(released.active, false)
})

test('an exited reviewer needs explicit release, not a name change or a cleanup token', async (t) => {
  const f = fixture(t)
  const child = spawn(process.execPath, ['-e', 'process.stdin.resume()'])
  t.after(() => child.kill())
  f.pid = child.pid
  const id = completed(f)
  f.panes = []
  const recover = () => f.exec('cleanup', id, '--confirmed-stopped')
  assert.throws(recover, /reviewer process still exists/)
  const exited = once(child, 'exit')
  child.stdin.end()
  await exited
  assert.throws(recover, new RegExp('reviewer exited; use release ' + id + ' --confirmed-stopped'))
  assert.equal(f.store.get(id).active, true)
  assert.throws(() => f.exec('release', id, '--cleaned', 'invalid'), /verify pane exit/)
  assert.equal(f.exec('release', id, '--confirmed-stopped').active, false)
})

test('a live renamed reviewer must restore its name and finish cleanup before release', (t) => {
  const f = fixture(t)
  const id = completed(f)
  f.a.name = 'rv-pi-99'
  assert.throws(
    () => f.exec('cleanup', id, '--confirmed-stopped'),
    /restore original reviewer name/,
  )
  assert.throws(() => f.exec('release', id, '--confirmed-stopped'), /cleanup confirmation/)
  f.a.name = name
  const { cleanup } = f.exec('cleanup', id)
  assert.equal(f.exec('release', id, '--cleaned', cleanup.token).cleanup.method, 'compact')
})

test('declared author drives the entire private lifecycle despite a detached caller', (t) => {
  const f = fixture(t)
  const warnings = t.mock.method(console, 'warn', () => {})
  const args = ['--author-pane', f.author.pane_id]
  f.a.tab_id = f.author.tab_id
  f.caller = { pane_id: 'other:p3', terminal_id: 'foreign' }
  assert.equal(f.exec('bind', name, ...args).owner, f.author.terminal_id)
  assert.match(warnings.mock.calls[0].arguments[0], /other:p3.*w:p2/)
  f.caller = null
  const r = f.exec('send', 'private', name, reviewer, 'commit', ...args)
  assert.equal(r.author.terminal, f.author.terminal_id)
  assert.equal(warnings.mock.callCount(), 2)
  assert.match(warnings.mock.calls[1].arguments[0], /unknown.*w:p2/)
  function finish(id) {
    f.caller = f.a
    f.exec('ack', id)
    f.exec('finish', id, reviewer, 'BLOCKED', 'revise')
    f.caller = null
  }
  finish(r.id)
  const next = f.exec('repeat', r.id, 'commit', ...args)
  finish(next.id)
  const { cleanup } = f.exec('cleanup', next.id, ...args)
  assert.equal(cleanup.operator, f.author.terminal_id)
  assert.equal(f.exec('release', next.id, '--cleaned', cleanup.token, ...args).active, false)
  assert.equal(f.delivered.length, 2)
})

test('missing or replaced declared pane never falls back to a valid caller', (t) => {
  const f = fixture(t)
  const send = (...args) => f.exec('send', 'shared', name, reviewer, 'commit', ...args)
  assert.throws(() => send('--author-pane', 'w:p9'), /author pane changed/)
  assert.throws(() => send('--author-pane'), /node scripts/)
  assert.throws(() => send('--author-pane', 'w:p2', '--author-pane', 'w:p9'), /node scripts/)
  let reads = 0
  f.onAuthor = () => {
    if (++reads === 2) f.author.terminal_id = 'replacement'
  }
  assert.throws(() => send('--author-pane', 'w:p2'), /author moved/)
  f.caller = null
  assert.throws(f.send, /Specify --author-pane/)
  assert.deepEqual(f.store.list(), [])
  assert.deepEqual(f.delivered, [])
})

test('seats distinguishes availability, layout drift, shell, orphan and busy without claims', (t) => {
  const f = fixture(t)
  const inspect = () => f.exec('seats')[0]
  assert.deepEqual(f.exec('status'), [])
  assert.equal(inspect().scope, 'shared')
  assert.equal(inspect().state, 'available')
  f.a.agent_status = 'working'
  assert.equal(inspect().state, 'busy')
  f.a.agent_status = 'idle'
  f.a.tab_id = 'author'
  assert.equal(inspect().state, 'unknown')
  f.exec('bind', name)
  assert.equal(inspect().state, 'orphaned')
  assert.deepEqual(f.exec('prune', '--apply').retired, [])
  f.panes.push(f.author)
  assert.equal(inspect().scope, 'private')
  assert.equal(inspect().state, 'available')
  f.a.tab_id = 'pool'
  assert.equal(inspect().state, 'unknown')
  f.a.tab_id = 'author'
  delete f.a.agent
  assert.equal(inspect().state, 'offline')
  assert.throws(() => f.exec('retire', 't1', 'wrong'), /binding/)
  assert.equal(f.store.owner('t1'), 't2')
  f.exec('retire', 't1', 't2')
  assert.equal(f.store.owner('t1'), undefined)
  assert.equal(f.panes.length, 2)
  assert.throws(() => f.exec('retire', 't1', 't2'), /binding/)
})

test('manual close during review keeps the claim until recovery, then prune preserves history', async (t) => {
  const f = fixture(t)
  const child = spawn(process.execPath, ['-e', 'process.stdin.resume()'])
  t.after(() => child.kill())
  f.pid = child.pid
  f.a.tab_id = 'author'
  f.exec('bind', name)
  const { id } = f.exec('send', 'private', name, reviewer, 'commit')
  f.panes = [f.author]
  const [row] = f.exec('seats')
  assert.equal(row.pane, null)
  assert.equal(row.request, id)
  assert.equal(row.state, 'busy')
  assert.throws(() => f.exec('retire', 't1', 't2'), /actively claimed/)
  assert.deepEqual(f.exec('prune', '--apply').retired, [])
  assert.equal(f.store.owner('t1'), 't2')
  assert.throws(() => f.exec('release', id, '--confirmed-stopped'), /still exists/)
  const exited = once(child, 'exit')
  child.stdin.end()
  await exited
  f.exec('release', id, '--confirmed-stopped')
  const history = f.store.get(id)
  assert.equal(f.exec('seats')[0].state, 'stale')
  const preview = f.exec('prune').candidates
  assert.equal(preview.length, 1)
  assert.equal(f.store.owner('t1'), 't2')
  assert.deepEqual(f.exec('prune', '--apply').retired, preview)
  assert.deepEqual(f.exec('seats'), [])
  assert.deepEqual(f.exec('prune', '--apply').retired, [])
  assert.deepEqual(f.store.get(id), history)
})

test('prune rejects incomplete lists and follows a terminal moved across workspaces', (t) => {
  const f = fixture(t)
  f.store.bind('t1', 't2')
  f.panes = [f.author]
  f.workspaces = [
    { workspace_id: 'w', pane_count: 1 },
    { workspace_id: 'new', pane_count: 1 },
  ]
  const apply = () => f.exec('prune', '--apply')
  assert.throws(apply, /incomplete/)
  f.panes.push({ ...f.a, workspace_id: 'new', pane_id: 'new:p1' })
  assert.deepEqual(apply().retired, [])
  delete f.panes[1].terminal_id
  assert.throws(apply, /incomplete/)
  f.panes = []
  f.workspaces = []
  assert.throws(apply, /incomplete/)
  assert.throws(() => f.exec('prune', '--force'), /node scripts/)
  assert.equal(f.store.owner('t1'), 't2')
})

test('a returning terminal, concurrent claim or replacement binding cancels the entire batch', (t) => {
  for (const change of ['live', 'claim', 'owner']) {
    const f = fixture(t)
    f.store.bind('first', 'author')
    f.store.bind('t1', 't2')
    f.panes = [f.author]
    let reads = 0
    f.onInspect = () => {
      if (++reads !== 2) return
      if (change === 'live') f.panes = [f.a]
      if (change === 'claim') f.store.reserve({ id: 'race', target, active: true })
      if (change === 'owner') {
        f.exec('retire', 't1', 't2')
        f.store.bind('t1', 'another')
      }
    }
    assert.throws(() => f.exec('prune', '--apply'), /reappeared|binding/)
    assert.equal(f.store.owner('first'), 'author')
    assert.equal(f.store.owner('t1'), change === 'owner' ? 'another' : 't2')
  }
})

test('bind rechecks the declared author before storing a private seat', (t) => {
  const f = fixture(t)
  f.a.tab_id = 'author'
  let reads = 0
  f.onAuthor = () => {
    if (++reads === 2) f.author.tab_id = 'moved'
  }
  assert.throws(() => f.exec('bind', name, '--author-pane', 'w:p2'), /author moved before binding/)
  assert.equal(f.store.owner('t1'), undefined)
})

test('release rejects missing tokens and unexpected recovery arguments', (t) => {
  const f = fixture(t)
  const { id } = f.send()
  for (const args of [[], ['--cleaned'], ['--new-session'], ['--confirmed-stopped', 'extra']]) {
    assert.throws(() => f.exec('release', id, ...args), /node scripts/)
  }
  assert.equal(f.store.get(id).active, true)
})
