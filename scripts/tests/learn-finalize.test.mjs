import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../learn-finalize.sh', import.meta.url))
const repo = { full_name: 'test/learn' }
const branch = 'learn/spec-0002-t1-batch-1'
const feature = 'feat/spec-0002-t1-ui'
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'learn-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const env = {
    ...process.env,
    PATH: dir + ':' + process.env.PATH,
    HOME: dir,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_COUNT: '0',
    MOCK: dir,
  }
  let cwd = join(dir, 'work')
  const run = (...args) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', env, stdio: 'pipe' }).trim()
  execFileSync('git', ['init', '--bare', '-q', join(dir, 'origin')], { env })
  execFileSync('git', ['init', '-q', '-b', 'dev', cwd], { env })
  run('config', 'user.name', 'fixture')
  run('config', 'user.email', 'fixture@example.invalid')
  run('remote', 'add', 'origin', join(dir, 'origin'))
  const write = (path, s) => writeFileSync(join(cwd, path), s)
  write('product', 'base')
  run('add', 'product')
  run('commit', '-qm', 'base')
  const base = run('rev-parse', 'HEAD')
  run('branch', branch)
  function change(text) {
    write('product', text)
    run('commit', '-qam', text)
    return run('rev-parse', 'HEAD')
  }
  run('switch', '-qc', feature)
  const opening = change('reference')
  run('switch', '-q', 'dev')
  const dev = change('new dev')
  const batch = {
    task: 'spec-0002-t1',
    batch: 1,
    state: 'open',
    base,
    maintainer: 'foamshadow',
    reference: { branch: feature, opening, previous: [], pr: 20 },
    members: [],
  }
  const api = {
    'pulls/20': {
      head: { repo, ref: feature, sha: opening },
      base: { ref: 'dev' },
      body: 'Feat-Base: ' + base,
    },
  }
  function member(author, pr, from = base) {
    const ref = branch + '-' + author.toLowerCase()
    const note = 'docs/learning/' + author + '/spec-0002-t1-batch-1.md'
    run('switch', '-qC', ref, from)
    mkdirSync(join(cwd, 'docs/learning', author), { recursive: true })
    write('product', 'student ' + author + ' #' + pr)
    write('added', 'student')
    write(note, 'notes ' + author)
    run('add', '.')
    run('commit', '-qm', 'independent ' + author)
    const head = run('rev-parse', 'HEAD')
    const entry = { author, pr, head, note, branch: ref, state: 'reviewed' }
    batch.members.push(entry)
    const title = '评审 ' + ref.replace('/', ' ') + '：学习实现'
    const body = 'Learn-Issue: #9\nAssisted-by: none\n'
    const hash = createHash('sha256')
      .update(title + '\n' + body)
      .digest('hex')
    api['pulls/' + pr] = {
      number: pr,
      state: 'open',
      draft: true,
      merged: false,
      title,
      body,
      base: { repo, ref: branch },
      head: { repo, ref, sha: head },
    }
    api['issues/' + pr + '/comments'] = [
      [
        {
          body:
            'REVIEW: PASS\ntarget ' + head + '\nbody-sha256: ' + hash + '\nReviewer: Pi:glm-5.4',
        },
      ],
    ]
    run('switch', '-q', branch)
    run('push', '-q', 'origin', ref)
    return entry
  }
  run('push', '-q', 'origin', '--all')
  const first = member('DevLMax28', 1)
  writeFileSync(
    join(dir, 'gh'),
    `#!/usr/bin/env node
const fs=require('node:fs')
const [cmd,path]=process.argv.slice(2)
if(cmd==='repo')console.log('test/learn')
else{
 const file=process.env.MOCK+'/api'
 const data=JSON.parse(fs.readFileSync(file))
 const value=data[path.replace('repos/test/learn/','')]
 if(!value)throw Error('unexpected request '+path)
 console.log(JSON.stringify(value))
}
`,
    { mode: 0o755 },
  )
  const head = () => run('rev-parse', 'HEAD')
  function invoke(pr, ...args) {
    api['issues/9'] = { state: 'open', body: JSON.stringify(batch) }
    writeFileSync(join(dir, 'api'), JSON.stringify(api))
    return spawnSync(cli, [String(pr), ...args], { cwd, env, encoding: 'utf8' })
  }
  function ok(...args) {
    const res = invoke(...args)
    assert.equal(res.status, 0, res.stderr)
    return JSON.parse(res.stdout)
  }
  function reject(pattern, ...args) {
    const original = head()
    const res = invoke(...args)
    assert.notEqual(res.status, 0)
    assert.match(res.stderr, pattern)
    assert.equal(head(), original)
    assert.equal(run('status', '--porcelain'), '')
    assert.equal(run('worktree', 'list', '--porcelain').match(/^worktree /gm).length, 1)
  }
  return {
    freshClone() {
      cwd = join(dir, 'fresh')
      execFileSync(
        'git',
        [
          'clone',
          '-q',
          '--single-branch',
          '--branch',
          branch,
          'file://' + join(dir, 'origin'),
          cwd,
        ],
        { env },
      )
      run('config', 'user.name', 'fixture')
      run('config', 'user.email', 'fixture@example.invalid')
    },
    api,
    batch,
    base,
    first,
    run,
    member,
    ok,
    reject,
    head,
    cwd,
    opening,
    dev,
    change,
    write,
    invoke,
  }
}

test('two members, local retry, remote receipt repair, branch cleanup and backup rebuild', (t) => {
  const { api, batch, first, member, run, head, ok, reject, base } = fixture(t)
  const second = member('codeever', 2)
  const a = ok(1)
  assert.equal(a.published, false)
  assert.equal(run('rev-parse', 'origin/' + branch), base)
  assert.equal(run('show', '-s', '--format=%P'), base + ' ' + first.head)
  assert.equal(run('diff', '--name-status', 'HEAD^1', 'HEAD'), 'A\t' + first.note)
  assert.equal(ok(1).commit, a.commit)
  assert.equal(ok(1, '--push').commit, a.commit)
  assert.equal(ok(1).published, true)
  Object.assign(first, { state: 'collected', commit: a.commit })
  run('push', 'origin', '--delete', first.branch)
  run('branch', '-D', first.branch)
  api['pulls/1'].state = 'closed'
  const b = ok(2, '--push')
  assert.equal(run('show', '-s', '--format=%P'), a.commit + ' ' + second.head)
  reject(/unknown or replaced/, 1)
  assert.equal(ok(2).commit, b.commit)
  Object.assign(second, { state: 'collected', commit: b.commit })
  assert.equal(ok(1).commit, a.commit)
  assert.equal(head(), b.commit)
  run('push', 'origin', '--delete', second.branch)
  run('branch', '-D', second.branch)
  run('push', 'origin', b.commit + ':refs/heads/backup/batch-1')
  run('switch', '-qc', 'rebuild', base)
  for (const m of [second, first]) {
    run('merge', '--no-ff', '--no-commit', '-s', 'ours', m.head)
    run('restore', '--source=' + m.head, '--staged', '--worktree', '--', m.note)
    run('commit', '-qm', 'rebuild')
  }
  for (const m of batch.members) {
    for (const ref of ['HEAD', 'origin/backup/batch-1'])
      run('merge-base', '--is-ancestor', m.head, ref)
  }
  assert.equal(run('diff', 'origin/' + branch, 'HEAD'), '')
  assert.equal(readFileSync(join(run('rev-parse', '--show-toplevel'), 'product'), 'utf8'), 'base')
  assert.equal(run('ls-files', 'added'), '')
})

test('rejects cross-batch, mismatched issue paths, stale approvals and an obsolete member SHA', (t) => {
  const { api, batch, first, reject, dev } = fixture(t)
  const pr = api['pulls/1']
  pr.base.ref = branch + '0'
  reject(/wrong PR/, 1)
  pr.base.ref = branch
  batch.batch = 2
  reject(/closed batch/, 1)
  batch.batch = 1
  const note = first.note
  first.note = 'product'
  reject(/wrong member/, 1)
  first.note = note
  pr.draft = false
  reject(/open draft/, 1)
  pr.draft = true
  pr.head.sha = dev
  reject(/snapshot mismatch/, 1)
  pr.head.sha = first.head
  pr.body += 'edited'
  reject(/stale PASS/, 1)
  pr.body = pr.body.slice(0, -6)
  api['issues/1/comments'].push([{ body: 'REVIEW: BLOCKED\nReviewer: Pi:glm-5.4' }])
  reject(/stale PASS/, 1)
})

test('rejects post-base dev and both live and deleted reference PR history', (t) => {
  const { member, reject, dev, opening, run } = fixture(t)
  member('codeever', 2, dev)
  reject(/inherited/, 2)
  member('pray-cheems', 3, opening)
  reject(/inherited/, 3)
  run('push', 'origin', '--delete', feature)
  reject(/inherited/, 3)
})

test('rewritten reference needs a recoverable old tip and rejects inherited old commits', (t) => {
  const { member, reject, base, opening, run, batch, api, change, ok } = fixture(t)
  member('codeever', 2, opening)
  run('switch', '-qC', feature, base)
  const next = change('rewritten')
  run('push', 'origin', '--delete', feature)
  run('push', 'origin', feature)
  run('switch', '-q', branch)
  api['pulls/20'].head.sha = next
  reject(/unrecorded/, 2)
  batch.reference.previous = [{ tip: opening, ref: 'backup/old' }]
  reject(/missing or changed backup/, 2)
  run('push', 'origin', opening + ':refs/heads/backup/old')
  reject(/inherited/, 2)
  assert.ok(ok(1).commit)
})

test('commit hook rewriting the candidate cannot contaminate the aggregate checkout', (t) => {
  const { reject, cwd } = fixture(t)
  writeFileSync(
    join(cwd, '.git/hooks/pre-commit'),
    '#!/bin/sh\necho modified > product\ngit add product\n',
    { mode: 0o755 },
  )
  reject(/unexpected recovery tree/, 1, '--push')
})

test('concurrent remote advance stops publication with original local tip intact', (t) => {
  const { reject, cwd, dev, run } = fixture(t)
  writeFileSync(
    join(cwd, '.git/hooks/post-commit'),
    '#!/bin/sh\ngit push origin ' + dev + ':refs/heads/' + branch + '\n',
    { mode: 0o755 },
  )
  reject(/remote refs changed/, 1, '--push')
  assert.equal(run('rev-parse', 'origin/' + branch), dev)
})

test('clean clone fetches a deleted product branch via PR head and verifies backups remotely', (t) => {
  const { run, api, batch, ok, reject, opening, freshClone } = fixture(t)
  run('push', 'origin', '--delete', feature)
  batch.reference.previous = [{ tip: opening, ref: 'backup/old' }]
  run('push', 'origin', opening + ':refs/heads/backup/old')
  api['pulls/20'].body = 'Feat-Base: ' + opening
  reject(/base mismatch/, 1)
  api['pulls/20'].body = 'Feat-Base: ' + batch.base
  freshClone()
  assert.throws(() => run('cat-file', '-t', opening))
  assert.ok(ok(1).commit)
})

test('malformed pass, wrong author, missing reference source and dirty tree stop before merge', (t) => {
  const { api, batch, first, reject, invoke, write, head, base } = fixture(t)
  batch.reference.pr = null
  reject(/confirmed start/, 1)
  batch.reference.start = 'confirmed record'
  first.author = 'unknown'
  reject(/invalid or duplicate author/, 1)
  first.author = 'DevLMax28'
  const pass = api['issues/1/comments'][0][0]
  pass.body = pass.body.replace('Pi:glm-5.4', 'none')
  reject(/agent PASS/, 1)
  write('product', 'uncommitted')
  assert.match(invoke(1).stderr, /dirty aggregate/)
  assert.equal(head(), base)
})

test('a frozen replacement SHA cannot silently replace an already collected member', (t) => {
  const { ok, batch, member, reject, first, run } = fixture(t)
  ok(1, '--push')
  batch.members = []
  run('push', 'origin', '--delete', first.branch)
  const next = member(first.author, 3)
  assert.notEqual(next.head, first.head)
  reject(/unknown or replaced/, 3)
})

test('a changed PR during candidate creation invalidates the frozen snapshot', (t) => {
  const { cwd, reject } = fixture(t)
  writeFileSync(
    join(cwd, '.git/hooks/post-commit'),
    `#!/bin/sh
sed -i 's/学习实现/标题漂移/' "$MOCK/api"
`,
    { mode: 0o755 },
  )
  reject(/stale PASS/, 1, '--push')
})

test('missing or non-regular note cannot enter the aggregate', (t) => {
  const { cwd, run, first, api, reject } = fixture(t)
  run('switch', first.branch)
  run('rm', first.note)
  run('commit', '-qm', 'no note')
  const replaceHead = () => {
    const next = run('rev-parse', 'HEAD')
    const c = api['issues/1/comments'][0][0]
    c.body = c.body.replace(first.head, next)
    api['pulls/1'].head.sha = first.head = next
    run('push', 'origin', first.branch)
    run('switch', branch)
  }
  replaceHead()
  reject(/non-regular note/, 1)
  run('switch', first.branch)
  mkdirSync(join(cwd, 'docs/learning', first.author), { recursive: true })
  execFileSync('ln', ['-s', '../../../product', first.note], { cwd })
  run('add', first.note)
  run('commit', '-qm', 'symlink')
  replaceHead()
  reject(/non-regular note/, 1)
})
