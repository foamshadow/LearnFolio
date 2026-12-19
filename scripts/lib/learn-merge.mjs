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
  run,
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

export function seal(pr, repo, comments) {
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

function expectedTree(dev, head, batch) {
  check(
    git('merge-base', '--all', batch.base, dev) === batch.base,
    'dev no longer contains learning base',
  )
  const tree = sha(git('merge-tree', '--write-tree', dev, head))
  verifyNotes(dev, tree, batch.members)
  return tree
}

// A newer dev tip can include unrelated work after this PR. Anchor the
// verification to the PR merge commit on the first-parent chain.
export function landing(landed, head, batch, evidence = {}) {
  evidence.landed = sha(landed)
  const dev = sha(remote('dev'))
  fetchCommits(dev, landed)
  const parents = git('show', '-s', '--format=%P', landed)
  const [base] = parents.split(' ')
  const tree = git('rev-parse', landed + '^{tree}')
  Object.assign(evidence, {
    actualDev: dev,
    parents,
    actualBase: base,
    tree,
    diff: git('diff', '--no-renames', '--name-status', sha(base), landed, '--'),
  })
  check(parents === base + ' ' + sha(head), 'unexpected landing parents')
  check(
    git('rev-list', '--first-parent', dev).split('\n').includes(landed),
    'landing missing from dev first-parent chain',
  )
  inspect(head, { batch })
  for (const m of batch.members) git('merge-base', '--is-ancestor', m.head, landed)
  evidence.recomputedTree = expectedTree(base, head, batch)
  return evidence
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
    const tree = expectedTree(dev, head, batch)
    if (remote('dev') === dev && remote(branch) === head)
      return {
        pr: pr.number,
        reviewHash: digest(pr.title + '\n' + pr.body),
        branch,
        head,
        dev,
        tree,
        base: batch.base,
        members: batch.members,
        subject: pr.title + ' (#' + pr.number + ')',
      }
  }
  throw Error('unstable remote refs; repeat preflight')
}

// GitHub pins only the head. Always verify the actual result before cleanup.
export function land(recheck, platform) {
  const initial = recheck()
  const backup = 'backup/learn-' + initial.pr + '-' + randomUUID()

  const evidence = {
    backup,
    expectedHead: initial.head,
    expectedDev: initial.dev,
    expectedTree: initial.tree,
    expectedDiff: initial.members.map((m) => 'A\t' + m.note).sort(),
  }
  try {
    git('push', '--no-follow-tags', 'origin', initial.head + ':refs/heads/' + backup)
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
    landing(landed, plan.head, plan, evidence)
    check(
      git('show', '-s', '--format=%s', landed) === plan.subject &&
        !git('show', '-s', '--format=%b', landed),
      'unexpected merge message',
    )
    check(evidence.tree === evidence.recomputedTree, 'unexpected landed tree')
    // Delete only unchanged refs. An already auto-deleted source needs no action.
    if (remote(plan.branch) !== null) platform.remove(plan.branch, plan.head)
    platform.remove(backup, plan.head)
    platform.verified?.(evidence)
    return landed
  } catch (error) {
    throw new Error(error.message + '; recovery evidence: ' + JSON.stringify(evidence), {
      cause: error,
    })
  }
}

export function liveSnapshot(repo, number) {
  check(/^[1-9]\d*$/.test(String(number)), 'invalid PR number')
  const api = apiFor(repo)
  const pr = JSON.parse(
    run('gh', [
      'pr',
      'view',
      String(number),
      '--repo',
      repo,
      '--json',
      'number,title,body,headRefOid,baseRefName,headRefName,isCrossRepository,state,isDraft,mergeable,mergeStateStatus,mergeCommit',
    ]),
  )
  check(pr.number === Number(number), 'wrong PR')
  const comments = api('issues/' + number + '/comments', '--paginate', '--slurp').flat()
  return { pr, comments }
}

export function githubLanding(initial, repo) {
  const api = apiFor(repo)
  return land(
    () => {
      const { pr, comments } = liveSnapshot(repo, initial.number)
      check(
        pr.state === 'OPEN' &&
          !pr.isDraft &&
          pr.mergeable === 'MERGEABLE' &&
          pr.mergeStateStatus === 'CLEAN',
        'PR no longer ready',
      )
      check(
        ['headRefName', 'headRefOid', 'title', 'body'].every((k) => initial[k] === pr[k]),
        'approved PR changed',
      )
      return prepare(pr, repo, comments)
    },
    {
      merge(plan) {
        const result = api(
          'pulls/' + plan.pr + '/merge',
          '--method',
          'PUT',
          '-f',
          'sha=' + plan.head,
          '-f',
          'merge_method=merge',
        )
        check(result.merged === true, 'GitHub did not confirm merge')
        return result.sha
      },
      verified({ expectedDev, actualBase, actualDev }) {
        console.error(
          '[learn-merge] verified',
          JSON.stringify({ expectedDev, actualBase, actualDev }),
        )
      },
      remove(name, expected) {
        // Conditional deletion only: a concurrent replacement must survive.
        const ref = 'refs/heads/' + name
        git(
          'push',
          '--no-follow-tags',
          '--force-with-lease=' + ref + ':' + expected,
          '--force-if-includes',
          'origin',
          ':' + ref,
        )
      },
    },
  )
}

// t3 changes this together with the branch vocabulary and CI directions.
const pilotEnabled = false
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [pr, repo, comments, mode] = process.argv.slice(2)
    const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
    if (mode === 'execute') {
      check(pilotEnabled, 'pilot closed until SPEC-0004 t3')
      console.log(JSON.stringify({ landed: githubLanding(read(pr), repo) }))
    } else {
      console.log(JSON.stringify(prepare(read(pr), repo, read(comments)), null, 2))
    }
  } catch (error) {
    console.error('[learn-merge]', error.message)
    process.exitCode = 1
  }
}
