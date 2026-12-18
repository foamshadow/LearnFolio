import { check, git } from './learn-batch.mjs'

export function noteEntry(head, note) {
  const entry = git('ls-tree', head, '--', note)
  check(
    entry.startsWith('100644 blob ') && entry.endsWith('\t' + note),
    'missing or non-regular note',
  )
  return entry
}

export function verifyNode(commit, parent, m) {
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
export function inspect(tip, { batch, member }) {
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
  return found.get(member?.author)
}
