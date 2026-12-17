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
    workspace_id: 'w',
    pane_id: 'w:p1',
    tab_id: 'pool',
    agent: 'pi',
    terminal_id: 't1',
    interactive_ready: true,
    agent_status: 'idle',
    agent_session: { value: 'abc' },
  }
  const author = { workspace_id: 'w', pane_id: 'w:p2', terminal_id: 't2', tab_id: 'author' }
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
      case 'pane current':
        return { pane: state.caller }
      case 'pane get':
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
        return { process_info: { foreground_process_group_id: process.pid } }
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
  assert.throws(() => f.exec('release', id, '--confirmed-stopped'), /claim changed/)
  assert.equal(f.store.get(id).active, true)
  f.onInspect = undefined
  f.a.name = 'rv-pi-99'
  f.exec('release', id, '--confirmed-stopped')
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
  assert.throws(() => f.exec('release', id), /uncertain/)
  f.a.pane_id = 'moved:p1'
  f.a.agent_session.value = 'replacement'
  assert.throws(() => f.exec('release', id, '--confirmed-stopped'), /changed/)
  f.a.agent_session.value = 'abc'
  f.panes = []
  assert.throws(() => f.exec('release', id, '--confirmed-stopped'), /still exists/)
  f.panes = [f.a]
  f.exec('release', id, '--confirmed-stopped')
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
  assert.throws(() => f.exec('release', id), /busy/)
  f.a.agent_status = 'done'
  f.caller = f.author
  f.exec('release', id)
  assert.deepEqual(f.exec('verify', id).actual, expected)
  const next = f.send()
  assert.notEqual(next.id, id)
  assert.throws(() => f.exec('release', id), /released/)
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
