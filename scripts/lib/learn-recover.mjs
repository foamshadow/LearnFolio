// Advisory only. Never update refs, the index or the checkout.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { check, git, run, sha } from './learn-batch.mjs'
import { landing, liveSnapshot, seal } from './learn-merge.mjs'

function diagnose(number, patch, report) {
  check(git('rev-parse', '--is-shallow-repository') === 'false', 'full clone required')
  const repo = run('gh', ['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'])
  const { pr, comments } = liveSnapshot(repo, number)
  check(pr.state === 'MERGED', 'PR not merged')
  const head = sha(pr.headRefOid)
  const landed = sha(pr.mergeCommit?.oid)
  const batch = seal(pr, repo, comments)
  Object.assign(report, { pr: pr.number, head, landed })
  landing(landed, head, batch, report)
  const { tree, recomputedTree, actualDev } = report
  if (tree === recomputedTree) return 'no-content-error'
  // Apply only M -> E on top of D, retaining later edits. Conflicted trees
  // must never be exported as patches, even if Git produced an object ID.
  let candidate
  try {
    candidate = sha(
      git('merge-tree', '--write-tree', '--merge-base=' + landed, actualDev, recomputedTree),
    )
  } catch (error) {
    if (error.status !== 1) throw error
    report.conflicts = error.stdout
    return 'conflict'
  }
  report.candidate = candidate
  report.changes = git('diff', '--no-renames', '--name-status', actualDev, candidate, '--')
  if (!report.changes) return 'already-corrected'
  if (patch) {
    const data = execFileSync(
      'git',
      [
        'diff',
        '--binary',
        '--full-index',
        '--no-ext-diff',
        '--no-textconv',
        '--no-renames',
        actualDev,
        candidate,
        '--',
      ],
      { maxBuffer: 32 * 1024 * 1024 },
    )
    writeFileSync(patch, data, { flag: 'wx', mode: 0o600 })
    report.patch = patch
  }
  return 'review-required'
}

process.env.GIT_NO_REPLACE_OBJECTS = '1'
const report = {}
try {
  const [number, flag, path, ...rest] = process.argv.slice(2)
  check(
    !rest.length && (flag === undefined || (flag === '--patch' && path)),
    'usage: learn:recover -- <PR> [--patch <new-file>]',
  )
  report.status = diagnose(number, path, report)
  if (report.status === 'conflict') process.exitCode = 2
} catch (error) {
  report.status = 'stopped'
  report.reason = error.message
  process.exitCode = 1
}
console.log(JSON.stringify(report, null, 2))
