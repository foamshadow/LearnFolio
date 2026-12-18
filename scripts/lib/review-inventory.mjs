import { pool, seat, requireValue } from './review-seats.mjs'

// Only an instance-wide listing can distinguish a closed terminal from a move.
function terminals(herdr) {
  const { workspaces } = herdr('workspace', 'list')
  const { panes } = herdr('pane', 'list')
  const validId = (id) => typeof id === 'string' && id.trim().length > 0
  const counts = new Map()
  const ids = new Set()
  const live = new Map()
  const incomplete = 'incomplete Herdr inventory; retry after layout stabilizes'
  requireValue(
    Array.isArray(workspaces) && workspaces.length && Array.isArray(panes) && panes.length,
    incomplete,
  )
  for (const w of workspaces) {
    requireValue(
      validId(w.workspace_id) &&
        !counts.has(w.workspace_id) &&
        Number.isSafeInteger(w.pane_count) &&
        w.pane_count >= 0,
      incomplete,
    )
    counts.set(w.workspace_id, w.pane_count)
  }
  for (const p of panes) {
    requireValue(
      validId(p.terminal_id) &&
        !live.has(p.terminal_id) &&
        validId(p.pane_id) &&
        !ids.has(p.pane_id) &&
        counts.get(p.workspace_id) > 0,
      incomplete,
    )
    ids.add(p.pane_id)
    live.set(p.terminal_id, p)
    counts.set(p.workspace_id, counts.get(p.workspace_id) - 1)
  }
  requireValue(
    [...counts.values()].every((n) => n === 0),
    incomplete,
  )
  return live
}

export function prune(herdr, store, apply) {
  const bindings = store.bindings()
  const live = terminals(herdr)
  const held = new Set(store.list().map((r) => r.target.terminal))
  const candidates = bindings.filter((b) => !live.has(b.terminal) && !held.has(b.terminal))
  if (!apply) return { candidates }
  if (candidates.length) {
    const again = terminals(herdr)
    requireValue(
      candidates.every((b) => !again.has(b.terminal)),
      'terminal reappeared; preview again',
    )
  }
  // SQLite rechecks each exact pair and its claim under one write lock.
  return store.retire(candidates)
}

export function inventory(herdr, store) {
  const live = terminals(herdr)
  const agents = new Map(herdr('agent', 'list').agents.map((a) => [a.terminal_id, a]))
  const owners = new Map(store.bindings().map((b) => [b.terminal, b.owner]))
  const active = store.list()
  const claims = new Map(active.map((r) => [r.target.terminal, r]))
  const heldPanes = new Map(active.map((r) => [r.target.pane, r]))
  const known = new Set([...owners.keys(), ...claims.keys()])
  for (const [terminal, p] of live) {
    if (seat.test(p.label) || seat.test(agents.get(terminal)?.name)) known.add(terminal)
  }
  return [...known].map((terminal) => {
    const p = live.get(terminal)
    const a = agents.get(terminal)
    const owner = owners.get(terminal)
    const claim = claims.get(terminal) ?? heldPanes.get(p?.pane_id)
    const name = a?.name ?? p?.label ?? claims.get(terminal)?.target.name
    const row = {
      terminal,
      owner,
      name,
      workspace: p?.workspace_id,
      tab: p?.tab_id,
      pane: p?.pane_id ?? null,
      scope: owner ? 'private' : claims.get(terminal)?.scope,
      request: claim?.id,
      phase: claim?.phase,
    }
    if (claim) return { ...row, state: 'busy' }
    if (!p) return { ...row, state: 'stale' }
    if (owner && !live.has(owner)) return { ...row, state: 'orphaned' }
    const { tab } = herdr('tab', 'get', p.tab_id)
    if (!owner && pool.test(tab.label)) row.scope = 'shared'
    const placed =
      tab.workspace_id === p.workspace_id &&
      (owner
        ? !pool.test(tab.label) &&
          live.get(owner).tab_id === p.tab_id &&
          live.get(owner).workspace_id === p.workspace_id
        : row.scope === 'shared')
    if (!placed) return { ...row, state: 'unknown' }
    if (!a && !p.agent) return { ...row, state: 'offline' }
    if (
      !a ||
      a.pane_id !== p.pane_id ||
      a.tab_id !== p.tab_id ||
      a.workspace_id !== p.workspace_id ||
      !a.agent ||
      a.agent !== p.agent ||
      seat.exec(a.name)?.[1] !== a.agent
    )
      return { ...row, state: 'unknown' }
    if ([p.agent_status, a.agent_status].includes('working')) return { ...row, state: 'busy' }
    const ready =
      a.interactive_ready &&
      [p.agent_status, a.agent_status].every((s) => ['idle', 'done'].includes(s))
    return { ...row, state: ready ? 'available' : 'unknown' }
  })
}
