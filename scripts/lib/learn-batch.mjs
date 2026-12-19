import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

export function check(ok, reason) {
  if (!ok) throw Error(reason)
}

export function run(command, args, cwd) {
  return execFileSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 32 * 1024 * 1024,
  }).trimEnd()
}
export const git = (...args) => run('git', args)
export function sha(value) {
  check(typeof value === 'string' && /^[0-9a-f]{40}$/.test(value), 'expected full SHA')
  return value
}

const rules = readFileSync(new URL('../../AGENTS.md', import.meta.url), 'utf8')
function keys(section) {
  const table = rules
    .split('\n' + section)[1]
    .split('\n\n')
    .find((block) => block.startsWith('|'))
  return new Set(
    table
      .split('\n')
      .slice(2)
      .map((row) => row.split('|')[1].replaceAll('`', '').trim()),
  )
}
export const authors = keys('## 作者键登记')
const harnesses = keys('harness 键（')
const models = keys('model 键（')

export function oneLine(body, prefix) {
  const hits = body.split(/\r?\n/).filter((line) => line.startsWith(prefix))
  check(hits.length === 1, 'expected a single ' + prefix)
  return hits[0].slice(prefix.length)
}

export function checkPass(pr, comments, { aggregate = false } = {}) {
  const last = comments
    .map((c) => c.body.trimEnd())
    .findLast((body) => /^REVIEW: (PASS|BLOCKED)(\r?\n|$)/.test(body))
  const hash = createHash('sha256')
    .update(pr.title + '\n' + pr.body)
    .digest('hex')
  check(
    last?.split(/\r?\n/)[0] === 'REVIEW: PASS' &&
      oneLine(last, 'target ') === (aggregate ? pr.headRefOid : pr.head.sha) &&
      oneLine(last, 'body-sha256: ') === hash,
    'missing or stale PASS',
  )
  const key = oneLine(last, 'Reviewer: ')
  if (aggregate && key === 'none' && last.endsWith('Reviewer: none')) return
  const [h, m, ...extra] = key.split(':')
  check(
    last.endsWith('Reviewer: ' + key) && !extra.length && harnesses.has(h) && models.has(m),
    'registered agent PASS required',
  )
}

export function parseBatch(issue, branch, state) {
  check(issue.state === 'open' && !issue.pull_request, 'expected open batch issue')
  const b = JSON.parse(issue.body)
  const match = /^learn\/(spec-\d{4}-t\d+)-batch-([1-9]\d*)$/.exec(branch)
  check(
    match &&
      b.task === match[1] &&
      b.batch === Number(match[2]) &&
      Number.isSafeInteger(b.batch) &&
      b.state === state &&
      authors.has(b.maintainer),
    'wrong or closed batch',
  )
  sha(b.base)
  check(Array.isArray(b.members) && b.members.length > 0, 'missing members')
  const seen = new Set()
  const prs = new Set()
  const heads = new Set()
  for (const member of b.members) {
    const short = member.author.toLowerCase()
    check(authors.has(member.author) && !seen.has(short), 'invalid or duplicate author')
    seen.add(short)
    check(
      member.branch === branch + '-' + short &&
        member.note === 'docs/learning/' + member.author + '/' + branch.slice(6) + '.md',
      'wrong member branch or note',
    )
    check(
      ['joined', 'reviewed', 'collected', 'withdrawn'].includes(member.state),
      'invalid member state',
    )
    if (['reviewed', 'collected'].includes(member.state)) {
      check(
        Number.isSafeInteger(member.pr) && member.pr > 0 && !prs.has(member.pr),
        'invalid or duplicate member PR',
      )
      prs.add(member.pr)
      check(!heads.has(sha(member.head)), 'duplicate member head')
      heads.add(member.head)
      if (member.state === 'collected') sha(member.commit)
    }
  }
  return b
}

export function issueNumber(body) {
  const id = oneLine(body, 'Learn-Issue: #')
  check(/^[1-9]\d*$/.test(id), 'invalid Learn-Issue')
  return id
}

export function apiFor(repo) {
  check(/^[\w.-]+\/[\w.-]+$/.test(repo), 'invalid repository')
  return (path, ...args) => JSON.parse(run('gh', ['api', 'repos/' + repo + '/' + path, ...args]))
}

// A closed member PR may have lost its source branch after collection.
export function verifyMember(api, repo, branch, issueId, member, pr) {
  check(
    pr.number === member.pr &&
      pr.base.repo.full_name === repo &&
      pr.base.ref === branch &&
      pr.head.repo?.full_name === repo &&
      !pr.merged &&
      issueNumber(pr.body) === issueId,
    'wrong PR base or repository',
  )
  check(
    pr.head.ref === member.branch &&
      pr.head.sha === member.head &&
      pr.title.startsWith('评审 ' + member.branch.replace('/', ' ') + '：') &&
      pr.title.split('：').slice(1).join('').trim(),
    'member snapshot mismatch',
  )
  checkPass(pr, api('issues/' + member.pr + '/comments', '--paginate', '--slurp').flat())
}

// Read all pages. A newer BLOCKED must not be masked by an older matching PASS.
export function snapshot(number, branch) {
  const repo = run('gh', ['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'])
  const api = apiFor(repo)
  const pr = api('pulls/' + number)
  const issueId = issueNumber(pr.body)
  const batch = parseBatch(api('issues/' + issueId), branch, 'open')
  const member = batch.members.find(
    (m) => m.pr === number && ['reviewed', 'collected'].includes(m.state),
  )
  check(member, 'member not frozen for this PR')
  verifyMember(api, repo, branch, issueId, member, pr)
  const product = verifyReference(api, repo, batch)
  return {
    batch,
    member,
    issueId,
    product,
    open: pr.state === 'open' && pr.draft === true,
    title: pr.title,
    body: pr.body,
  }
}

// A sealed batch must still agree with its product PR or confirmed start.
export function verifyReference(api, repo, batch) {
  const ref = batch.reference
  check(
    ref.branch.startsWith('feat/' + batch.task + '-') &&
      /^feat\/[a-z0-9-]+$/.test(ref.branch) &&
      Array.isArray(ref.previous),
    'invalid reference',
  )
  if (ref.startBase !== undefined)
    check(sha(ref.startBase) === batch.base, 'confirmed start base mismatch')
  let product = null
  if (ref.pr !== null) {
    check(Number.isSafeInteger(ref.pr) && ref.pr > 0, 'invalid product PR')
    const p = api('pulls/' + ref.pr)
    check(
      p.base.ref === 'dev' &&
        p.head.repo?.full_name === repo &&
        p.head.ref === ref.branch &&
        oneLine(p.body, 'Feat-Base: ') === batch.base,
      'reference base mismatch',
    )
    product = sha(p.head.sha)
  } else
    check(
      ref.startBase === batch.base && typeof ref.start === 'string' && ref.start.trim(),
      'missing confirmed start record',
    )
  return product
}
