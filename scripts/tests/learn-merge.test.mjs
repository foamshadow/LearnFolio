import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { branch, fixture } from './learn-fixture.mjs'
import { prepare, land } from '../lib/learn-merge.mjs'

const cli = fileURLToPath(new URL('../merge.sh', import.meta.url))
const digest = (s) => createHash('sha256').update(s).digest('hex')

function sealed(t) {
  const f = fixture(t)
  const { api, batch, first, ok, dir, env, cwd, run } = f
  const receipt = ok(1, '--push')
  Object.assign(first, { state: 'collected', commit: receipt.commit })
  api['pulls/1'].state = 'closed'
  run('push', 'origin', '--delete', first.branch)
  batch.state = 'sealed'
  const title = '合并 ' + branch.replace('/', ' ') + '：收录笔记'
  const pr = {
    number: 42,
    isCrossRepository: false,
    title,
    headRefName: branch,
    baseRefName: 'dev',
    headRefOid: receipt.commit,
    state: 'OPEN',
    isDraft: false,
    mergeable: 'MERGEABLE',
    mergeStateStatus: 'CLEAN',
  }
  api.aggregate = pr
  function save() {
    writeFileSync(join(dir, 'api'), JSON.stringify(api))
  }
  function freeze() {
    api['issues/9'].body = JSON.stringify(batch)
    pr.body =
      'Learn-Issue: #9\nLearn-Seal: ' +
      digest(api['issues/9'].body) +
      batch.members
        .filter((m) => m.state === 'collected')
        .map((m) => '\nLearn-Member: ' + m.author + ' #' + m.pr + ' ' + m.head + ' ' + m.note)
        .join('') +
      '\nAssisted-by: none\n'
    approve()
  }
  function approve() {
    api.comments = [
      {
        id: 44,
        html_url: 'https://example.invalid/42',
        body:
          'REVIEW: PASS\ntarget ' +
          pr.headRefOid +
          '\nbody-sha256: ' +
          digest(title + '\n' + pr.body) +
          '\nReviewer: Pi:glm-5.4\n',
      },
    ]
    save()
  }
  freeze()
  const invoke = (...args) =>
    spawnSync('bash', [cli, '42', ...args], { cwd, env, encoding: 'utf8' })
  function reject(pattern, ...args) {
    const r = invoke(...args)
    assert.notEqual(r.status, 0)
    assert.match(r.stderr, pattern)
  }
  // Each node:test file has its own process. Scope imported Git operations to the sandbox.
  const previous = process.cwd()
  const initial = { ...process.env }
  process.chdir(cwd)
  Object.assign(process.env, env)
  t.after(() => {
    process.chdir(previous)
    process.env = initial
  })
  const plan = () => prepare(pr, 'test/learn', api.comments)
  const bare = (...args) => run('--git-dir=' + join(dir, 'origin'), ...args)
  const backups = () => bare('for-each-ref', '--format=%(refname)', 'refs/heads/backup')
  function advance() {
    const newer = run('commit-tree', f.dev + '^{tree}', '-p', f.dev, '-m', 'concurrent dev')
    run('push', 'origin', newer + ':refs/heads/dev')
    return newer
  }
  function recover(...args) {
    pr.state = 'MERGED'
    pr.mergeCommit ??= { oid: bare('rev-parse', 'dev') }
    api['issues/42/comments'] = [api.comments]
    save()
    const result = spawnSync(
      process.execPath,
      [fileURLToPath(new URL('../lib/learn-recover.mjs', import.meta.url)), '42', ...args],
      { cwd, env, encoding: 'utf8' },
    )
    assert.ok(result.stdout, result.stderr)
    return JSON.parse(result.stdout)
  }
  return { ...f, pr, recover, save, freeze, approve, invoke, reject, plan, bare, backups, advance }
}

// Simulate a server which performs one atomic compare-and-swap of both refs.
// No test flag is accepted by the production shell entry point.
function server(
  f,
  {
    before = () => {},
    autoDelete = true,
    broken = false,
    squash = false,
    followDev = false,
    after = () => {},
  } = {},
) {
  const { bare, run, dir, env } = f
  return {
    merge({ dev, head, tree, subject, method }) {
      assert.equal(method, 'merge')
      before()
      if (followDev) {
        dev = bare('rev-parse', 'dev')
        run('fetch', 'origin', 'dev')
        tree = run('merge-tree', '--write-tree', dev, head)
      }
      const commit = run(
        'commit-tree',
        broken ? dev + '^{tree}' : tree,
        '-p',
        dev,
        ...(squash ? [] : ['-p', head]),
        '-m',
        subject,
      )
      run('push', 'origin', commit + ':refs/pending/42')
      const action = autoDelete ? 'delete' : 'verify'
      execFileSync('git', ['--git-dir=' + join(dir, 'origin'), 'update-ref', '--stdin'], {
        env,
        stdio: 'pipe',
        input: `start\n${action} refs/heads/${branch} ${head}\nupdate refs/heads/dev ${commit} ${dev}\ndelete refs/pending/42 ${commit}\nprepare\ncommit\n`,
      })
      after(commit)
      return commit
    },
    remove(name, expected) {
      bare('update-ref', '-d', 'refs/heads/' + name, expected)
    },
  }
}

test('task merge dry-run and rejected modes never submit merges', (t) => {
  const f = sealed(t)
  const r = f.invoke('--dry-run')
  assert.equal(r.status, 0, r.stderr)
  assert.equal(JSON.parse(r.stdout).dev, f.dev)
  f.reject(/squash is forbidden/, '--mode', 'docs', '--dry-run')
  f.pr.isCrossRepository = true
  f.save()
  f.reject(/invalid aggregate/, '--dry-run')
  f.pr.headRefName = f.first.branch
  f.pr.baseRefName = branch
  f.save()
  f.reject(/only an aggregate/, '--yes')
  assert.equal(f.backups(), '')
  assert.equal(f.bare('rev-parse', 'dev'), f.dev)
})

test('seal, frozen manifest, member PASS and exact recovery commit must match', (t) => {
  const f = sealed(t)
  f.api['pulls/20'].body = 'Feat-Base: ' + f.dev
  f.save()
  assert.throws(f.plan, /reference base mismatch/)
  f.api['pulls/20'].body = 'Feat-Base: ' + f.base
  f.batch.state = 'open'
  f.freeze()
  assert.throws(f.plan, /closed batch/)
  f.batch.state = 'sealed'
  f.freeze()
  f.api['issues/9'].body += ' '
  f.save()
  assert.throws(f.plan, /sealed issue changed/)
  f.freeze()
  f.pr.body = f.pr.body.replace('#1 ', '#2 ')
  f.approve()
  assert.throws(f.plan, /manifest mismatch/)
  f.first.commit = f.dev
  f.freeze()
  assert.throws(f.plan, /recovery SHA changed/)
  f.first.commit = f.head()
  f.api['issues/1/comments'][0][0].body = 'REVIEW: BLOCKED'
  f.freeze()
  assert.throws(f.plan, /stale PASS/)
  f.api.comments.push({ body: 'REVIEW: BLOCKED' })
  assert.throws(f.plan, /stale PASS/)
})

test('withdrawn learning base and a pre-existing note stop a previously valid plan', (t) => {
  const f = sealed(t)
  f.plan()
  const reset = f.run('commit-tree', f.dev + '^{tree}', '-m', 'unrelated')
  f.run('push', 'origin', reset + ':refs/heads/other')
  f.bare('update-ref', 'refs/heads/dev', reset, f.dev)
  assert.throws(f.plan, /learning base|merge-base/)
  const collision = f.run('commit-tree', 'HEAD^{tree}', '-p', f.dev, '-m', 'already present')
  f.run('push', 'origin', collision + ':refs/heads/duplicate')
  f.bare('update-ref', 'refs/heads/dev', collision, reset)
  assert.throws(f.plan, /first-parent diff/)
})

test('recompute against advanced dev, verify both parents and clean retained source', (t) => {
  const f = sealed(t)
  let attempts = 0,
    newer
  const landed = land(
    () => {
      if (++attempts === 2) newer = f.advance()
      return f.plan()
    },
    server(f, { autoDelete: false }),
  )
  assert.equal(f.run('show', '-s', '--format=%P', landed), newer + ' ' + f.head())
  assert.equal(f.run('diff', '--name-status', newer, landed), 'A\t' + f.first.note)
  f.run('merge-base', '--is-ancestor', f.first.head, landed)
  assert.equal(f.backups(), '')
  assert.equal(f.bare('branch', '--list', branch), '')
})

test('late dev advance prevents landing, retains recovery ref and preserves source', (t) => {
  const f = sealed(t)
  let newer
  assert.throws(
    () =>
      land(
        f.plan,
        server(f, {
          before: () => {
            newer = f.advance()
          },
        }),
      ),
    /recovery evidence/,
  )
  assert.equal(f.bare('rev-parse', 'dev'), newer)
  assert.equal(f.bare('rev-parse', branch), f.head())
  assert.equal(f.bare('rev-parse', f.backups()), f.head())
})

test('auto-deleted source and bad landed tree retain remote backup and diff evidence', (t) => {
  const f = sealed(t)
  assert.throws(
    () => land(f.plan, server(f, { broken: true })),
    (e) => {
      assert.match(e.message, /unexpected landed tree/)
      const evidence = JSON.parse(e.message.split('recovery evidence: ')[1])
      assert.equal(evidence.expectedDev, f.dev)
      assert.equal(evidence.expectedHead, f.head())
      assert.equal(evidence.landed, f.bare('rev-parse', 'dev'))
      assert.notEqual(evidence.tree, evidence.expectedTree)
      assert.equal(evidence.diff, '')
      return true
    },
  )
  assert.equal(f.bare('branch', '--list', branch), '')
  const backup = f.backups()
  const expected = f.head()
  f.freshClone('dev')
  f.run('fetch', 'origin', backup)
  assert.equal(f.run('rev-parse', 'FETCH_HEAD'), expected)
  f.run('merge-base', '--is-ancestor', f.first.head, 'FETCH_HEAD')
})

test('squash loses ancestry despite a matching tree, fresh clone recovers from backup', (t) => {
  const f = sealed(t)
  const expected = f.head()
  assert.throws(() => land(f.plan, server(f, { squash: true })), /unexpected landing parents/)
  const backup = f.backups()
  assert.equal(f.bare('branch', '--list', branch), '')
  f.freshClone('dev')
  assert.throws(() => f.run('cat-file', '-t', expected))
  f.run('fetch', 'origin', backup)
  assert.equal(f.run('rev-parse', 'FETCH_HEAD'), expected)
  f.run('merge-base', '--is-ancestor', f.first.head, 'FETCH_HEAD')
})

test('late source change prevents landing and cleanup', (t) => {
  const f = sealed(t)
  assert.throws(
    () =>
      land(
        f.plan,
        server(f, { before: () => f.bare('update-ref', 'refs/heads/' + branch, f.dev, f.head()) }),
      ),
    /recovery evidence/,
  )
  assert.equal(f.bare('rev-parse', 'dev'), f.dev)
  assert.equal(f.bare('rev-parse', branch), f.dev)
  assert.equal(f.bare('rev-parse', f.backups()), f.head())
})

test('two members survive auto-deletion with only their notes in dev', (t) => {
  const f = sealed(t)
  f.batch.state = 'open'
  const second = f.member('codeever', 2)
  const receipt = f.ok(2, '--push')
  Object.assign(second, { state: 'collected', commit: receipt.commit })
  f.pr.headRefOid = receipt.commit
  f.batch.state = 'sealed'
  f.freeze()
  const landed = land(f.plan, server(f))
  for (const m of f.batch.members) f.run('merge-base', '--is-ancestor', m.head, landed)
  assert.deepEqual(
    f.run('diff', '--name-only', f.dev, landed).split('\n').sort(),
    [second.note, f.first.note].sort(),
  )
  assert.equal(f.backups(), '')
})

test('late dev advance and a later PR do not invalidate a valid landing', (t) => {
  const f = sealed(t)
  let newer
  const landed = land(
    f.plan,
    server(f, {
      before: () => {
        newer = f.run(
          'commit-tree',
          f.opening + '^{tree}',
          '-p',
          f.dev,
          '-m',
          'concurrent product change',
        )
        f.run('push', 'origin', newer + ':refs/heads/dev')
      },
      followDev: true,
      after(commit) {
        const next = f.run('commit-tree', commit + '^{tree}', '-p', commit, '-m', 'later')
        f.run('push', 'origin', next + ':refs/heads/dev')
      },
    }),
  )
  assert.equal(f.run('rev-parse', landed + '^1'), newer)
  assert.equal(f.run('show', landed + ':product'), 'reference')
  assert.notEqual(f.bare('rev-parse', 'dev'), landed)
  assert.equal(f.backups(), '')
  f.pr.mergeCommit = { oid: landed }
  assert.equal(f.recover().status, 'no-content-error')
})

function contaminate(f) {
  const plan = f.plan()
  // A server error introduces student code alongside the approved note.
  const landed = f.run(
    'commit-tree',
    f.first.head + '^{tree}',
    '-p',
    plan.dev,
    '-p',
    plan.head,
    '-m',
    plan.subject,
  )
  assert.throws(
    () =>
      land(f.plan, {
        merge() {
          f.run('push', 'origin', landed + ':refs/heads/dev', ':refs/heads/' + branch)
          return landed
        },
      }),
    /unexpected landed tree/,
  )
  f.pr.mergeCommit = { oid: landed }
  f.run('switch', '-q', '--detach', landed)
  return landed
}

test('diagnosis preserves later edits and produces a reviewable patch only on request', (t) => {
  const f = sealed(t)
  contaminate(f)
  f.write(f.first.note, 'updated later')
  f.write('unrelated', 'later')
  f.run('add', '.')
  f.run('commit', '-qm', 'later')
  f.run('push', 'origin', 'HEAD:dev')
  const patch = join(f.dir, 'candidate.patch')
  const report = f.recover()
  assert.equal(report.status, 'review-required', JSON.stringify(report))
  assert.equal(report.changes, 'D\tadded\nM\tproduct')
  assert.equal(f.run('show', report.candidate + ':' + f.first.note), 'updated later')
  assert.equal(f.run('show', report.candidate + ':unrelated'), 'later')
  assert.equal(f.run('show', report.candidate + ':product'), 'new dev')
  assert.equal(f.recover('--patch', patch).patch, patch)
  assert.equal(f.recover('--patch', patch).status, 'stopped')
  assert.equal(f.run('status', '--porcelain'), '')
  assert.equal(f.bare('rev-parse', 'dev'), f.head())
  f.run('apply', '--index', patch)
  assert.equal(f.run('write-tree'), report.candidate)
  f.run('commit', '-qm', 'repair')
  f.run('push', 'origin', 'HEAD:dev')
  assert.equal(f.recover().status, 'already-corrected')
})

test('conflicting later edit or invalid seal cannot export a candidate', (t) => {
  const f = sealed(t)
  contaminate(f)
  f.write('product', 'later conflict')
  f.run('commit', '-qam', 'later')
  f.run('push', 'origin', 'HEAD:dev')
  const patch = join(f.dir, 'candidate.patch')
  assert.equal(f.recover('--patch', patch).status, 'conflict')
  f.api['issues/9'].body += ' '
  assert.equal(f.recover('--patch', patch).status, 'stopped')
  assert.equal(existsSync(patch), false)
  assert.equal(f.bare('rev-parse', f.backups()), f.pr.headRefOid)
})

test('GitHub adapter sends reviewed head and merge method after backup, cleans verified refs', (t) => {
  const f = sealed(t)
  const p = f.plan()
  f.api['issues/42/comments'] = [f.api.comments]
  f.api.landing = f.run('commit-tree', p.tree, '-p', p.dev, '-p', p.head, '-m', p.subject)
  f.save()
  const result = f.invoke('--yes')
  assert.equal(result.status, 0, result.stderr)
  assert.equal(JSON.parse(result.stdout).landed, f.api.landing)
  assert.equal(f.bare('rev-parse', 'dev'), f.api.landing)
  assert.equal(f.backups(), '')
  assert.equal(f.bare('branch', '--list', branch), '')
})

test('a note introduced in the last race window blocks cleanup and repair even if identical', (t) => {
  const f = sealed(t)
  assert.throws(
    () =>
      land(
        f.plan,
        server(f, {
          followDev: true,
          before() {
            const changed = f.run('commit-tree', 'HEAD^{tree}', '-p', f.dev, '-m', 'existing note')
            f.run('push', 'origin', changed + ':refs/heads/dev')
          },
        }),
      ),
    /unexpected first-parent diff/,
  )
  assert.equal(f.bare('rev-parse', f.backups()), f.head())
  assert.equal(f.recover().status, 'stopped')
})
