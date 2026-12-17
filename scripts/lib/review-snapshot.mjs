import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { requireValue } from './review-seats.mjs'

export function run(cmd, args, cwd) {
  return execFileSync(cmd, args, {
    encoding: 'utf8',
    cwd,
    timeout: 30000,
    maxBuffer: 8 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}
const git = (cwd, ...args) => run('git', args, cwd)

export function subject(kind, arg) {
  if (kind === 'commit') {
    const cwd = git(process.cwd(), 'rev-parse', '--show-toplevel')
    requireValue(!arg, 'commit takes no PR number')
    return { kind, cwd }
  }
  requireValue(kind === 'pr' && /^[1-9][0-9]*$/.test(arg), 'expected commit or pr NUMBER')
  const repo = run('gh', ['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'])
  requireValue(/^[\w.-]+\/[\w.-]+$/.test(repo), 'invalid repository')
  return { kind, repo, number: arg }
}

export function snapshot(obj) {
  if (obj.kind === 'commit') {
    const parent = git(obj.cwd, 'rev-parse', '--verify', 'HEAD')
    const tree = git(obj.cwd, 'write-tree')
    requireValue(tree !== git(obj.cwd, 'rev-parse', parent + '^{tree}'), 'empty staged diff')
    return { parent, tree }
  }
  const pr = JSON.parse(
    run('gh', [
      'pr',
      'view',
      obj.number,
      '--repo',
      obj.repo,
      '--json',
      'headRefOid,title,body,state',
    ]),
  )
  requireValue(
    pr.state === 'OPEN' &&
      /^[0-9a-f]{40}$/.test(pr.headRefOid) &&
      typeof pr.title === 'string' &&
      typeof pr.body === 'string',
    'invalid or closed PR',
  )
  const hash = createHash('sha256')
    .update(pr.title + '\n' + pr.body)
    .digest('hex')
  return { head: pr.headRefOid, hash }
}

export function reviewerKey(key, name) {
  const registry = readFileSync(fileURLToPath(new URL('../../AGENTS.md', import.meta.url)), 'utf8')
  const [harness, model, ...extra] = key.split(':')
  function registered(section, value) {
    const block = registry.split('\n' + section + ' 键（')[1]?.split(/\n(?:### |model 键)/)[0]
    return block?.split('\n').some((line) => line.startsWith('| `' + value + '` |'))
  }
  const runtime = { ClaudeCode: 'claude', ZCode: 'zcode', DSH: 'dsh', Pi: 'pi', Codex: 'codex' }
  requireValue(
    !extra.length &&
      name.split('-')[1] === runtime[harness] &&
      registered('harness', harness) &&
      registered('model', model),
    'unregistered or mismatched reviewer',
  )
  return key
}

export function checkComment(r, verdict, url) {
  const { repo, number } = r.object
  const prefix = 'https://github.com/' + repo + '/pull/' + number + '#issuecomment-'
  const id = url.slice(prefix.length)
  requireValue(url.startsWith(prefix) && /^\d+$/.test(id), 'expected PR issue comment link')
  const c = JSON.parse(run('gh', ['api', 'repos/' + repo + '/issues/comments/' + id]))
  const lines = c.body.trimEnd().split(/\r?\n/)
  requireValue(
    c.html_url === url &&
      lines[0] === 'REVIEW: ' + verdict &&
      lines.includes('target ' + r.expected.head) &&
      lines.includes('body-sha256: ' + r.expected.hash) &&
      lines.includes('request ' + r.id) &&
      lines.at(-1) === 'Reviewer: ' + r.reviewer,
    'formal comment mismatch',
  )
}

export function checkCommit(r, sha) {
  const { cwd } = r.object
  requireValue(
    /^[0-9a-f]{40,64}$/.test(sha) && git(cwd, 'rev-parse', 'HEAD') === sha,
    'expected full current commit SHA',
  )
  const [parents, tree, ...trailers] = git(
    cwd,
    'show',
    '-s',
    '--format=%P%n%T%n%(trailers:only)',
    sha,
  ).split('\n')
  requireValue(
    parents === r.expected.parent && tree === r.expected.tree,
    'STOP PUSH: commit parent or tree changed, correct attribution and repeat review',
  )
  requireValue(
    trailers.includes('Reviewed-by: ' + r.reviewer) &&
      !trailers.includes('Assisted-by: ' + r.reviewer),
    'STOP PUSH: missing or non-independent review trailer',
  )
  return { sha, parents, tree }
}
