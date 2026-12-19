// SPEC-0004. Record once, before the first commit. A rebase must never
// silently turn a pre-pilot task into an eligible learning source.
import { mkdirSync, readFileSync, writeFileSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apiFor, check, git, oneLine, run, sha } from './learn-batch.mjs'

export function eligible(base, dev) {
  sha(base)
  sha(dev)
  check(git('rev-parse', '--is-shallow-repository') === 'false', 'full clone required')
  // Find the policy merge on dev itself, not a marker on a topic branch.
  const merges = git('log', '--first-parent', '--merges', '--format=%H%x09%s', dev, '--')
  const anchor = merges
    .split('\n')
    .filter((line) =>
      /^[a-f0-9]{40}\t合并 spec-0004-t3 learn-pilot-rules：.+ \(#[1-9]\d*\)$/.test(line),
    )
  check(anchor.length === 1, 'missing or ambiguous learning pilot merge')
  const policy = anchor[0].slice(0, 40)
  const history = git('rev-list', '--first-parent', dev, '--').split('\n')
  const index = history.indexOf(base)
  check(index >= 0, 'learning base missing from dev first-parent history')
  check(index <= history.indexOf(policy), 'learning base predates pilot')
  return policy
}

function record(create, number) {
  const branch = git('symbolic-ref', '--short', 'HEAD')
  check(/^feat\/[a-z0-9]+(-[a-z0-9]+)*$/.test(branch), 'checkout a feat branch first')
  const dir = join(git('rev-parse', '--git-common-dir'), 'learn-starts')
  const path = join(dir, branch.slice(5))
  if (create) {
    const base = sha(git('rev-parse', 'HEAD'))
    check(
      base === git('rev-parse', 'refs/remotes/origin/dev'),
      'start must match fetched origin/dev',
    )
    mkdirSync(dir, { recursive: true })
    writeFileSync(path, base + '\n', { flag: 'wx' })
  }
  const base = sha(readFileSync(path, 'utf8').trim())
  git('merge-base', '--is-ancestor', base, 'HEAD')
  if (number !== undefined) {
    check(/^[1-9]\d*$/.test(number), 'expected product PR number')
    const repo = run('gh', ['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'])
    const pr = apiFor(repo)('pulls/' + number)
    check(
      pr.base.ref === 'dev' &&
        pr.head.repo?.full_name === repo &&
        pr.head.ref === branch &&
        oneLine(pr.body, 'Feat-Base: ') === base,
      'PR differs from local start',
    )
  }
  return base
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.env.GIT_NO_REPLACE_OBJECTS = '1'
  try {
    const [action, arg, ...extra] = process.argv.slice(2)
    check(!extra.length && (arg === undefined || action !== 'start'), 'unexpected argument')
    if (action === 'start' || action === 'show')
      console.log('Feat-Base: ' + record(action === 'start', arg))
    else if (action === 'eligible') {
      const dev = sha(git('rev-parse', 'refs/remotes/origin/dev'))
      console.log(JSON.stringify({ policy: eligible(arg, dev), base: arg, dev }))
    } else throw Error('expected start, show or eligible')
  } catch (error) {
    console.error('[learn-start]', error.message)
    process.exitCode = 1
  }
}
