import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { authorPane, requireValue } from './review-seats.mjs'

// Herdr calls stay outside SQLite write transactions. Commit each transition
// only if no other process has advanced the inspected claim.
export function lifecycle(store, seat, herdr) {
  function transition(before, change) {
    return store.update(before.id, (row) => {
      requireValue(isDeepStrictEqual(before, row), 'claim changed; inspect status again')
      change(row)
    })
  }

  function retire(row) {
    row.active = false
    row.released = new Date().toISOString()
  }

  function previous(id) {
    const old = store.get(id)
    requireValue(old.active && old.result && !old.cleanup, 'round not ready for repeat')
    return old
  }

  function deliver(r, prior) {
    // A repeat retains the old lock through preflight. Swap active rows and
    // mark possible delivery in one transaction, including on process failure.
    if (prior) {
      return store.exclusive(() => {
        transition(prior, (row) => {
          retire(row)
          row.next = r.id
        })
        store.reserve({ ...r, phase: 'sending' })
      })
    }
    transition(r, (row) => {
      row.phase = 'sending'
    })
  }

  function cleanup(id, recovery, anchor) {
    const r = store.get(id)
    requireValue(
      r.active && (!r.cleanup || recovery) && r.phase !== 'reserved',
      'cleanup unavailable; inspect status',
    )
    const operator = authorPane(herdr, anchor)
    requireValue(
      operator.terminal_id && operator.terminal_id !== r.target.terminal,
      'invalid operator',
    )
    requireValue(recovery || operator.terminal_id === r.author.terminal, 'not the original author')
    const current = seat.checkRelease(r, recovery)
    requireValue(current, `reviewer exited; use release ${id} --confirmed-stopped`)
    requireValue(current.name === r.target.name, 'restore original reviewer name first')
    requireValue(
      !r.cleanup ||
        r.cleanup.operator !== operator.terminal_id ||
        current.pane_id !== r.cleanup.pane,
      'cleanup already started',
    )
    return transition(r, (row) => {
      row.cleanup = {
        token: randomUUID(),
        operator: operator.terminal_id,
        pane: current.pane_id,
        started: new Date().toISOString(),
      }
      row.phase = 'cleaning'
    })
  }

  function release(id, option, token, anchor) {
    const r = store.get(id)
    requireValue(r.active, 'request already released')
    const stopped = option === '--confirmed-stopped'
    const current = seat.checkRelease(r, stopped || !!r.cleanup)
    if (current) {
      // Agent attests to fresh cleanup evidence. Never infer this from idle.
      requireValue(
        ['--cleaned', '--new-session'].includes(option) && token && token === r.cleanup?.token,
        'cleanup confirmation required',
      )
      requireValue(
        current.name === r.target.name && current.pane_id === r.cleanup.pane,
        'cleanup target changed',
      )
      const operator = authorPane(herdr, anchor)
      requireValue(operator.terminal_id === r.cleanup.operator, 'wrong cleanup operator')
      const p = herdr('pane', 'get', current.pane_id).pane
      requireValue(
        p.terminal_id === r.target.terminal && p.label === r.target.name,
        'restore idle pane label first',
      )
    } else {
      requireValue(stopped, 'explicit recovery required')
      if (anchor) authorPane(herdr, anchor)
    }
    return transition(r, (row) => {
      if (current) {
        row.cleanup.confirmed = new Date().toISOString()
        row.cleanup.method = option === '--new-session' ? 'new-session' : 'compact'
      }
      retire(row)
    })
  }

  return { previous, deliver, cleanup, release }
}
