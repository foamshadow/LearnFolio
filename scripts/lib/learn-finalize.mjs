import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { check, git, run, sha, snapshot } from './learn-batch.mjs'

function clean(branch, tip) {
  check(
    git('symbolic-ref', '--short', 'HEAD') === branch && git('rev-parse', 'HEAD') === tip,
    'local batch moved',
  )
  check(!git('status', '--porcelain', '--untracked-files=all'), 'dirty aggregate worktree')
  for (const file of [
    'MERGE_HEAD',
    'CHERRY_PICK_HEAD',
    'REVERT_HEAD',
    'rebase-merge',
    'rebase-apply',
    'sequencer',
  ]) {
    check(!existsSync(git('rev-parse', '--git-path', file)), 'operation in progress')
  }
}

function readRefs(branch, { batch, member, product }) {
  const ref = batch.reference
  const names = ['dev', branch, member.branch, ref.branch]
  for (const old of ref.previous) {
    check(/^backup\/[a-zA-Z0-9._/-]+$/.test(old.ref), 'invalid backup ref')
    git('check-ref-format', 'refs/heads/' + old.ref)
    names.push(old.ref)
  }
  const lines = git('ls-remote', '--heads', 'origin', ...names.map((n) => 'refs/heads/' + n))
  check(lines, 'missing remote refs')
  const heads = new Map(
    lines.split('\n').map((line) => {
      const [id, name] = line.split('\t')
      return [name.slice(11), sha(id)]
    }),
  )
  const dev = sha(heads.get('dev'))
  const remote = sha(heads.get(branch))
  const source = heads.get(member.branch)
  if (source) check(source === member.head, 'remote member changed')
  const current = heads.get(ref.branch)
  const oldTips = ref.previous.map((old) => {
    check(heads.get(old.ref) === sha(old.tip), 'missing or changed backup')
    return old.tip
  })
  const observed = ref.opening === 'unpublished' ? null : sha(ref.opening)
  check(
    current || product || !observed || oldTips.includes(observed),
    'reference vanished without backup',
  )
  return { dev, remote, source, current, oldTips, observed, product }
}

function fetchHistory(refs) {
  const ids = [
    refs.dev,
    refs.remote,
    refs.source,
    refs.current,
    refs.product,
    ...refs.oldTips,
  ].filter(Boolean)
  git('fetch', '--no-tags', '--no-write-fetch-head', 'origin', ...new Set(ids))
  for (const id of ids) check(git('cat-file', '-t', id) === 'commit', 'missing commit ' + id)
}

function ancestor(base, tip) {
  return git('merge-base', '--all', base, tip) === base
}

function provenance(base, head, refs) {
  check(head !== base && ancestor(base, head) && ancestor(base, refs.dev), 'wrong learning base')
  const { current, product, oldTips, observed } = refs
  if (observed && !oldTips.includes(observed)) {
    for (const tip of [current, product].filter(Boolean)) {
      check(
        ancestor(observed, tip) || oldTips.some((old) => ancestor(observed, old)),
        'unrecorded reference rewrite',
      )
    }
  }
  // An intersection after base exists iff a maximal common ancestor is outside base's history.
  for (const tip of new Set([refs.dev, current, product, ...oldTips].filter(Boolean))) {
    check(ancestor(base, tip), 'reference lacks learning base')
    for (const common of git('merge-base', '--all', head, tip).split('\n')) {
      check(ancestor(common, base), 'member inherited dev or reference history')
    }
  }
}

function noteEntry(head, note) {
  const entry = git('ls-tree', head, '--', note)
  check(
    entry.startsWith('100644 blob ') && entry.endsWith('\t' + note),
    'missing or non-regular note',
  )
  return entry
}

function verifyNode(commit, parent, m) {
  check(
    git('show', '-s', '--format=%P', commit) === parent + ' ' + m.head,
    'unexpected recovery parents',
  )
  check(
    git('diff', '--no-renames', '--name-status', parent, commit, '--') === 'A\t' + m.note &&
      noteEntry(commit, m.note) === noteEntry(m.head, m.note),
    'unexpected recovery tree',
  )
}

// A crash after push but before issue writeback is recoverable from the two parents.
function inspect(tip, { batch, member }) {
  let parent = batch.base
  const found = new Map()
  const nodes = git('rev-list', '--first-parent', '--reverse', batch.base + '..' + tip)
  for (const commit of nodes.split('\n').filter(Boolean)) {
    const second = git('rev-parse', commit + '^2')
    const m = batch.members.find(
      (x) => x.head === second && (x.state === 'collected' || x === member),
    )
    check(m && !found.has(m.author), 'unknown or replaced member in aggregate')
    verifyNode(commit, parent, m)
    if (m.state === 'collected') check(m.commit === commit, 'recorded recovery SHA changed')
    found.set(m.author, commit)
    parent = commit
  }
  check(
    parent === tip && batch.members.every((m) => m.state !== 'collected' || found.has(m.author)),
    'aggregate does not match register',
  )
  return found.get(member.author)
}

function build(parent, { head, note, branch }) {
  noteEntry(head, note)
  check(!git('ls-tree', parent, '--', note), 'note exists')
  const dir = mkdtempSync(join(tmpdir(), 'learn-finalize-'))
  const work = join(dir, 'candidate')
  const local = (...args) => run('git', args, work)
  try {
    git('worktree', 'add', '--detach', work, parent)
    try {
      local('merge', '--no-ff', '--no-commit', '-s', 'ours', head)
      check(local('rev-parse', 'MERGE_HEAD') === head, 'wrong MERGE_HEAD')
      local('restore', '--source=' + head, '--staged', '--worktree', '--', note)
      check(
        local('diff', '--cached', '--no-renames', '--name-status') === 'A\t' + note,
        'unexpected staged paths',
      )
      local('commit', '-m', '收录 ' + branch.replace('/', ' ') + ' 学习笔记')
      const commit = local('rev-parse', 'HEAD')
      verifyNode(commit, parent, { head, note })
      return commit
    } finally {
      // Only the disposable worktree created above can be discarded.
      git('worktree', 'remove', '--force', work)
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

function finalize(input, option, ...extra) {
  check(
    /^[1-9]\d*$/.test(input) &&
      Number.isSafeInteger(Number(input)) &&
      !extra.length &&
      (option === undefined || option === '--push'),
    'usage: scripts/learn-finalize.sh MEMBER_PR [--push]',
  )
  check(git('rev-parse', '--is-shallow-repository') === 'false', 'full clone required')
  const branch = git('symbolic-ref', '--short', 'HEAD')
  const start = git('rev-parse', 'HEAD')
  check(/^learn\/spec-\d{4}-t\d+-batch-\d+$/.test(branch), 'checkout the aggregate branch first')
  clean(branch, start)
  const number = Number(input)
  const data = snapshot(number, branch)
  const { member, batch, issueId } = data
  const refs = readRefs(branch, data)
  fetchHistory(refs)
  const remoteCommit = inspect(refs.remote, data)
  if (remoteCommit) {
    check(ancestor(start, refs.remote), 'local aggregate diverged')
    return {
      issueId,
      member: member.author,
      pr: number,
      head: member.head,
      commit: remoteCommit,
      note: member.note,
      published: true,
    }
  }
  check(data.open && refs.source === member.head, 'open draft with live frozen head required')
  provenance(batch.base, member.head, refs)
  let commit
  if (start === refs.remote) {
    commit = build(start, member)
  } else {
    // Allow exactly one locally verified recovery to be retried with --push.
    check(
      inspect(start, data) === start && git('rev-parse', start + '^1') === refs.remote,
      'aggregate out of date',
    )
    commit = start
  }
  check(isDeepStrictEqual(snapshot(number, branch), data), 'PR or batch changed during recovery')
  check(isDeepStrictEqual(readRefs(branch, data), refs), 'remote refs changed during recovery')
  clean(branch, start)
  if (option === '--push') {
    git('push', '--no-follow-tags', 'origin', commit + ':refs/heads/' + branch)
    check(
      readRefs(branch, data).remote === commit,
      'verify remote receipt before updating register',
    )
  }
  // Advance to the already verified two-parent commit without a second merge node.
  if (start !== commit) git('merge', '--ff-only', '--no-overwrite-ignore', commit)
  check(git('rev-parse', 'HEAD') === commit, 'local tip mismatch')
  return {
    issueId,
    member: member.author,
    pr: number,
    head: member.head,
    commit,
    note: member.note,
    published: option === '--push',
  }
}

try {
  console.log(JSON.stringify(finalize(...process.argv.slice(2)), null, 2))
} catch (error) {
  console.error('[learn-finalize]', error.message)
  process.exitCode = 1
}
