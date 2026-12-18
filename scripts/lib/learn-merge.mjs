// SPEC-0004 t2. The CLI only prepares a plan. No switch or environment variable
// can turn an ordinary GitHub head-only merge into a guarded merge.
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  apiFor,
  check,
  checkPass,
  git,
  issueNumber,
  oneLine,
  parseBatch,
  sha,
  verifyMember,
} from './learn-batch.mjs'
import { inspect, noteEntry } from './learn-history.mjs'

function remote(branch) {
  const line = git('ls-remote', '--refs', 'origin', 'refs/heads/' + branch)
  return line ? sha(line.split('\t')[0]) : null
}

function fetchCommits(...ids) {
  git('fetch', '--no-write-fetch-head', '--no-tags', 'origin', ...ids)
  for (const id of ids) check(git('cat-file', '-t', id) === 'commit', 'expected commit ' + id)
}

function seal(pr, repo, comments) {
  const branch = pr.headRefName
  check(
    /^learn\/spec-\d{4}-t\d+-batch-[1-9]\d*$/.test(branch) &&
      pr.baseRefName === 'dev' &&
      pr.isCrossRepository === false &&
      pr.title.startsWith('合并 ' + branch.replace('/', ' ') + '：') &&
      pr.title.split('：').slice(1).join('').trim(),
    'invalid aggregate title or direction',
  )
  checkPass(pr, comments, { aggregate: true })
  const api = apiFor(repo)
  const issueId = issueNumber(pr.body)
  const issue = api('issues/' + issueId)
  const batch = parseBatch(issue, branch, 'sealed')
  check(oneLine(pr.body, 'Learn-Seal: ') === digest(issue.body), 'sealed issue changed')
  const members = batch.members.filter((m) => m.state !== 'withdrawn')
  check(
    members.length && members.every((m) => m.state === 'collected'),
    'uncollected or empty batch',
  )
  const lines = pr.body.split(/\r?\n/).filter((line) => line.startsWith('Learn-Member: '))
  check(
    lines.length === members.length &&
      members.every((m) =>
        lines.includes(`Learn-Member: ${m.author} #${m.pr} ${m.head} ${m.note}`),
      ),
    'member manifest mismatch',
  )
  for (const m of members) verifyMember(api, repo, branch, issueId, m, api('pulls/' + m.pr))
  return { base: batch.base, members }
}

const digest = (text) => createHash('sha256').update(text).digest('hex')

function verifyNotes(dev, tree, members) {
  const diff = git('diff', '--no-renames', '--name-status', dev, tree, '--').split('\n').sort()
  const expected = members.map((m) => 'A\t' + m.note).sort()
  check(
    JSON.stringify(diff) === JSON.stringify(expected),
    'unexpected first-parent diff ' + JSON.stringify(diff),
  )
  for (const m of members)
    check(noteEntry(tree, m.note) === noteEntry(m.head, m.note), 'note contents changed: ' + m.note)
}

export function prepare(pr, repo, comments) {
  check(git('rev-parse', '--is-shallow-repository') === 'false', 'full clone required')
  const branch = pr.headRefName
  const head = sha(pr.headRefOid)
  const batch = seal(pr, repo, comments)
  for (let attempt = 0; attempt < 3; attempt++) {
    const dev = sha(remote('dev'))
    check(remote(branch) === head, 'aggregate head moved')
    fetchCommits(dev, head)
    inspect(head, { batch })
    check(
      git('merge-base', '--all', batch.base, dev) === batch.base,
      'dev no longer contains learning base',
    )
    const tree = sha(git('merge-tree', '--write-tree', dev, head))
    verifyNotes(dev, tree, batch.members)
    if (remote('dev') === dev && remote(branch) === head)
      return {
        pr: pr.number,
        reviewHash: digest(pr.title + '\n' + pr.body),
        branch,
        head,
        dev,
        tree,
        members: batch.members,
        subject: pr.title + ' (#' + pr.number + ')',
      }
  }
  throw Error('unstable remote refs; repeat preflight')
}

// Only a platform enforcing BOTH expected refs and a two-parent merge may
// implement this operation. The local bare-repo fixture supplies the contract.
export function land(recheck, platform) {
  const initial = recheck()
  const backup = 'backup/learn-' + initial.pr + '-' + randomUUID()
  git('push', '--no-follow-tags', 'origin', initial.head + ':refs/heads/' + backup)
  const evidence = {
    backup,
    expectedHead: initial.head,
    expectedDev: initial.dev,
    expectedTree: initial.tree,
    expectedDiff: initial.members.map((m) => 'A\t' + m.note).sort(),
  }
  try {
    check(remote(backup) === initial.head, 'missing recovery ref')
    const plan = recheck()
    check(
      plan.reviewHash === initial.reviewHash &&
        plan.head === initial.head &&
        plan.branch === initial.branch &&
        plan.pr === initial.pr,
      'reviewed batch changed',
    )
    evidence.expectedDev = plan.dev
    evidence.expectedTree = plan.tree
    const landed = sha(platform.merge({ ...plan, method: 'merge' }))
    evidence.landed = landed
    fetchCommits(landed)
    evidence.parents = git('show', '-s', '--format=%P', landed)
    evidence.tree = git('rev-parse', landed + '^{tree}')
    evidence.diff = git('diff', '--no-renames', '--name-status', plan.dev, landed, '--')
    evidence.actualDev = remote('dev')
    check(
      evidence.actualDev === landed && evidence.parents === plan.dev + ' ' + plan.head,
      'unexpected landing parents or dev',
    )
    check(
      git('show', '-s', '--format=%s', landed) === plan.subject &&
        !git('show', '-s', '--format=%b', landed),
      'unexpected merge message',
    )
    check(evidence.tree === plan.tree, 'unexpected landed tree')
    verifyNotes(plan.dev, landed, plan.members)
    for (const m of plan.members) git('merge-base', '--is-ancestor', m.head, landed)
    // Delete only unchanged refs. An already auto-deleted source needs no action.
    if (remote(plan.branch) !== null) platform.remove(plan.branch, plan.head)
    platform.remove(backup, plan.head)
    return landed
  } catch (error) {
    throw new Error(error.message + '; recovery evidence: ' + JSON.stringify(evidence), {
      cause: error,
    })
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [pr, repo, comments] = process.argv.slice(2)
    const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
    console.log(JSON.stringify(prepare(read(pr), repo, read(comments)), null, 2))
  } catch (error) {
    console.error('[learn-merge]', error.message)
    process.exitCode = 1
  }
}
