import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { branch, feature, fixture } from './learn-fixture.mjs'

function rules(t) {
  const f = fixture(t)
  function run(program, path, args = [], env = {}) {
    const file = fileURLToPath(new URL(path, import.meta.url))
    return spawnSync(program, [file, ...args], {
      cwd: f.cwd,
      env: { ...f.env, ...env },
      encoding: 'utf8',
    })
  }
  function title(head, base, title, options = {}) {
    const event = join(f.dir, 'event.json')
    const repo = { full_name: 'test/learn' }
    const pr = {
      head: {
        ref: head,
        sha: options.sha ?? f.opening,
        repo: options.fork ? { full_name: 'fork/learn' } : repo,
      },
      base: { ref: base, sha: f.dev, repo },
      title,
      draft: options.draft ?? true,
      body: options.body ?? 'Learn-Issue: #9\nAssisted-by: none',
    }
    writeFileSync(event, JSON.stringify({ pull_request: pr }))
    return run('bash', '../../.github/scripts/check-title.sh', [], {
      PR_TITLE: title,
      HEAD_REF: head,
      BASE_REF: base,
      GITHUB_EVENT_PATH: event,
    })
  }
  return {
    ...f,
    title,
    start: (...args) => run(process.execPath, '../lib/learn-start.mjs', args),
    script: run,
  }
}
function pass(r) {
  assert.equal(r.status, 0, r.stderr + r.stdout)
}
function fail(r) {
  assert.equal(r.status, 1, r.stderr + r.stdout)
}

test('record once at task start, keep original SHA through a rebase and reject stale records', (t) => {
  const f = rules(t)
  f.run('switch', '-qc', 'feat/spec-0002-t2-ui', f.dev)
  fail(f.start('show'))
  const initial = f.start('start')
  pass(initial)
  assert.equal(initial.stdout.trim(), 'Feat-Base: ' + f.dev)
  f.write('independent', 'ui')
  f.run('add', 'independent')
  f.run('commit', '-qm', 'ui')
  f.run('switch', '-q', 'dev')
  const later = f.change('newer dev')
  f.run('push', 'origin', 'dev')
  f.run('switch', '-q', 'feat/spec-0002-t2-ui')
  f.run('branch', 'backup/feat/spec-0002-t2-ui-before-rebase')
  f.run('rebase', later)
  assert.equal(f.start('show').stdout, initial.stdout)
  fail(f.start('start'))
  const pr = f.api['pulls/20']
  pr.head.ref = 'feat/spec-0002-t2-ui'
  pr.head.sha = f.head()
  pr.body = initial.stdout
  writeFileSync(join(f.dir, 'api'), JSON.stringify(f.api))
  pass(f.start('show', '20'))
  pr.body = 'Feat-Base: ' + later
  writeFileSync(join(f.dir, 'api'), JSON.stringify(f.api))
  fail(f.start('show', '20'))
  pass(f.start('eligible', f.base))
  fail(f.start('eligible', f.beforePilot))
  fail(f.start('eligible', f.opening))
  fail(f.start('eligible', ''))
})

test('product PR and confirmed pre-PR start must agree with the registered base', (t) => {
  const f = rules(t)
  const product = (body) => f.title(feature, 'dev', '合并 spec-0002-t1 ui：引入布局', { body })
  const line = 'Feat-Base: ' + f.base
  pass(product(line + '\nAssisted-by: none'))
  const pilot = 'feat/spec-0004-t3-learn-pilot-rules'
  const pilotTitle = '合并 spec-0004-t3 learn-pilot-rules：启用学习批次'
  pass(f.title(pilot, 'dev', pilotTitle, { body: line }))
  fail(f.title(pilot, 'dev', '合并 spec-0004-t3 other：其他', { body: line }))
  fail(f.title(feature, 'dev', pilotTitle, { body: line }))
  for (const value of [
    '',
    line + '\n' + line,
    'Feat-Base: deadbeef',
    'Feat-Base: ' + f.opening,
    'Feat-Base: ' + f.dev,
  ])
    fail(product(value))
  f.batch.reference.startBase = f.dev
  f.reject(/start base mismatch/, 1)
  f.batch.reference.pr = null
  f.batch.reference.start = 'record'
  delete f.batch.reference.startBase
  f.reject(/confirmed start/, 1)
  f.batch.reference.startBase = f.base
  assert.ok(f.ok(1).commit)
})

test('only same-repo same-batch registered draft members and aggregates have CI routes', (t) => {
  const { title, first } = rules(t)
  const member = first.branch
  const review = '评审 ' + member.replace('/', ' ') + '：学习'
  const merge = '合并 ' + branch.replace('/', ' ') + '：收录'
  pass(title(member, branch, review))
  pass(title(branch, 'dev', merge, { draft: false }))
  for (const opts of [{ draft: false }, { fork: true }, { body: '' }])
    fail(title(member, branch, review, opts))
  for (const target of [
    'dev',
    'main',
    branch + '0',
    branch.replace('t1', 't2'),
    branch.replace('0002', '0003'),
  ])
    fail(title(member, target, review))
  fail(title(member, branch, review.replace('batch-1', 'batch-2')))
  fail(title(branch + '-nobody', branch, review.replace('devlmax28', 'nobody')))
  fail(title(branch, 'dev', merge.replace('t1', 't2')))
  fail(title(branch, 'dev', merge, { fork: true }))
  fail(title(branch, 'main', merge))
  fail(title(feature, branch, review))
})

test('ordinary routes and ci-ok preserve required title and attribution checks', (t) => {
  const { title, script } = rules(t)
  pass(title('docs/example', 'dev', 'docs: 说明'))
  pass(title('fix/ci-test', 'dev', '合并 fix test：修复'))
  pass(title('hotfix/web-test', 'main', '合并 hotfix test：修复（发布 v1.0.1）'))
  pass(title('backport/web-test', 'dev', '合并 hotfix test：backport 自 v1.0.1'))
  pass(title('dev', 'main', '合并 Phase 1 收口：v1.0.0'))
  fail(title(feature, 'main', '合并 spec-0002-t1 ui：错误方向'))
  const gate = (env) =>
    script('bash', '../../.github/scripts/aggregate.sh', [], {
      EVENT: 'pull_request',
      CHANGES: 'success',
      TITLE: 'success',
      PR_META: 'success',
      ATTRIBUTION: 'success',
      WEB: 'skipped',
      WEB_CHANGED: 'false',
      API: 'skipped',
      API_CHANGED: 'false',
      ...env,
    })
  pass(gate({}))
  fail(gate({ TITLE: 'failure' }))
  fail(gate({ ATTRIBUTION: 'skipped' }))
  fail(gate({ WEB_CHANGED: 'true' }))
  pass(
    gate({
      EVENT: 'push',
      WEB: 'success',
      API: 'success',
      TITLE: 'skipped',
      PR_META: 'skipped',
      CHANGES: 'skipped',
    }),
  )
})

test('member PR checks run on draft data, and a new comment or stale snapshot blocks recovery', (t) => {
  const f = rules(t)
  const pr = f.api['pulls/1']
  const event = join(f.dir, 'draft.json')
  writeFileSync(event, JSON.stringify({ pull_request: pr }))
  pass(f.script('bash', '../../.github/scripts/check-pr-meta.sh', [], { GITHUB_EVENT_PATH: event }))
  const trailers = (head) =>
    f.script('bash', '../../.github/scripts/check-attribution.sh', [], {
      EVENT: 'pull_request',
      BASE_SHA: f.base,
      HEAD_SHA: head,
    })
  pass(trailers(f.first.head))
  const bad = f.run('commit-tree', f.first.head + '^{tree}', '-p', f.base, '-m', 'unsigned')
  fail(trailers(bad))
  const comments = f.api['issues/1/comments'][0]
  comments.push({ body: 'REVIEW: BLOCKED\nReviewer: Pi:glm-5.4' })
  f.reject(/stale PASS/, 1)
  comments.push(comments[0])
  pr.title += ' modified'
  f.reject(/stale PASS/, 1)
})
