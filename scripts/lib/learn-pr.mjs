// CI only. Git history establishes ancestry, not who declared the start.
import { readFileSync } from 'node:fs'
import { authors, check, git, issueNumber, oneLine, sha } from './learn-batch.mjs'

function validate(pr) {
  const { HEAD_REF: head, BASE_REF: base, PR_TITLE: title } = process.env
  check(
    pr.head.ref === head && pr.base.ref === base && pr.title === title,
    'event does not match PR',
  )
  if (head.startsWith('feat/')) {
    const start = sha(oneLine(pr.body || '', 'Feat-Base: '))
    git('merge-base', '--is-ancestor', start, sha(pr.head.sha))
    check(
      git('rev-list', '--first-parent', sha(pr.base.sha)).split('\n').includes(start),
      'Feat-Base must be on dev first-parent history',
    )
    check(
      (head === 'feat/spec-0004-t3-learn-pilot-rules') ===
        title.startsWith('合并 spec-0004-t3 learn-pilot-rules：'),
      'pilot merge title must identify its rules',
    )
    return
  }
  check(
    pr.base.repo.full_name && pr.head.repo?.full_name === pr.base.repo.full_name,
    'same repository required',
  )
  issueNumber(pr.body || '')
  const aggregate = base === 'dev'
  const batch = aggregate ? head : base
  check(/^learn\/spec-\d{4}-t\d+-batch-[1-9]\d*$/.test(batch), 'invalid learning batch')
  if (!aggregate) {
    check(pr.draft === true, 'member PR must remain draft')
    const matches = [...authors].filter((a) => head === batch + '-' + a.toLowerCase())
    check(matches.length === 1, 'expected registered member of the same task and batch')
  }
  const prefix = (aggregate ? '合并 ' : '评审 ') + head.replace('/', ' ') + '：'
  check(
    title.startsWith(prefix) && title.slice(prefix.length).trim(),
    'expected ' + prefix + '一句话',
  )
}

try {
  validate(JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).pull_request)
} catch (error) {
  console.error('::error::' + error.message)
  process.exitCode = 1
}
