const pool = /^review-pool-([0-9]+)$/
const seat = /^rv-([a-z][a-z0-9]*)-[0-9]+$/

export function requireValue(ok, message) {
  if (!ok) throw Error(message)
}

export function poolPlan(tabs) {
  const pools = tabs.filter((t) => pool.test(t.label)).sort((a, b) => number(a) - number(b))
  const free = pools.find((t) => t.pane_count > 0 && t.pane_count < 4)
  if (free) return { tab: free.tab_id }
  const next = pools.length ? number(pools.at(-1)) + 1 : 1
  return { label: 'review-pool-' + String(next).padStart(2, '0') }

  function number(t) {
    return Number(pool.exec(t.label)[1])
  }
}

export function seats(herdr, store) {
  const caller = () => herdr('pane', 'current', '--current').pane
  const panes = () => herdr('pane', 'list').panes
  const tab = (id) => herdr('tab', 'get', id).tab
  const processId = (id) =>
    herdr('pane', 'process-info', '--pane', id).process_info.foreground_process_group_id

  function location(scope, p, author) {
    const t = tab(p.tab_id)
    requireValue(
      author.workspace_id === p.workspace_id &&
        p.workspace_id === t.workspace_id &&
        author.terminal_id &&
        p.terminal_id &&
        author.terminal_id !== p.terminal_id,
      'wrong workspace or self dispatch',
    )
    if (scope === 'shared') {
      requireValue(pool.test(t.label) && !store.owner(p.terminal_id), 'not a shared seat')
    } else {
      requireValue(
        scope === 'private' && !pool.test(t.label) && author.tab_id === p.tab_id,
        'not in author tab',
      )
    }
  }

  // Bind an existing seat only on explicit adoption by its creator.
  function bind(name) {
    const author = caller()
    requireValue(seat.test(name), 'invalid seat')
    const p = herdr('agent', 'get', name).agent
    location('private', p, author)
    store.bind(p.terminal_id, author.terminal_id)
    return { owner: author.terminal_id, terminal: p.terminal_id }
  }

  function resolve(scope, name, author) {
    const match = seat.exec(name)
    requireValue(match, 'expected rv-<harness>-<number>, not a legacy seat')
    const a = herdr('agent', 'get', name).agent
    const p = herdr('pane', 'get', a.pane_id).pane
    requireValue(
      a.name === name &&
        a.agent === match[1] &&
        a.terminal_id === p.terminal_id &&
        p.agent === a.agent &&
        p.tab_id === a.tab_id &&
        p.workspace_id === a.workspace_id &&
        p.pane_id === a.pane_id,
      'seat identity mismatch',
    )
    location(scope, p, author)
    if (scope === 'private')
      requireValue(
        store.owner(p.terminal_id) === author.terminal_id,
        'private seat not bound to author',
      )
    requireValue(
      a.interactive_ready &&
        ['idle', 'done'].includes(a.agent_status) &&
        ['idle', 'done'].includes(p.agent_status),
      'seat not ready',
    )
    const pid = processId(p.pane_id)
    requireValue(Number.isSafeInteger(pid) && pid > 1, 'missing reviewer process')
    return {
      name,
      pane: p.pane_id,
      terminal: p.terminal_id,
      workspace: p.workspace_id,
      tab: p.tab_id,
      pid,
      session: a.agent_session?.value,
    }
  }

  function assertReviewer(target) {
    const p = caller()
    requireValue(
      p.terminal_id === target.terminal &&
        p.pane_id === target.pane &&
        p.workspace_id === target.workspace &&
        p.tab_id === target.tab &&
        p.agent === seat.exec(target.name)[1] &&
        processId(p.pane_id) === target.pid &&
        (!target.session || p.agent_session?.value === target.session),
      'wrong reviewer identity',
    )
  }

  function checkRelease(r, stopped) {
    if (r.phase === 'reserved') return
    requireValue(r.result || stopped, 'delivery uncertain: confirm original request stopped first')
    const target = r.target
    const current = panes().find((p) => p.terminal_id === target.terminal)
    if (!current) {
      requireValue(stopped, 'verify pane exit and termination explicitly')
      try {
        process.kill(target.pid, 0)
      } catch (e) {
        if (e.code === 'ESRCH') return
        throw e
      }
      throw Error('reviewer process still exists')
    }
    // A label may have been cleared or reassigned. Only follow the original terminal.
    const a = herdr('agent', 'get', current.pane_id).agent
    requireValue(
      a.terminal_id === target.terminal &&
        a.agent === seat.exec(target.name)[1] &&
        (a.name === target.name || stopped) &&
        current.pane_id === a.pane_id &&
        (a.pane_id === target.pane || stopped) &&
        processId(a.pane_id) === target.pid &&
        (!target.session || a.agent_session?.value === target.session) &&
        a.interactive_ready &&
        ['idle', 'done'].includes(a.agent_status),
      'moved, changed or busy reviewer',
    )
  }

  function create(scope, name) {
    const author = caller()
    requireValue(seat.test(name) && ['shared', 'private'].includes(scope), 'invalid scope or seat')
    requireValue(
      !herdr('agent', 'list').agents.some((a) => a.name === name) &&
        !panes().some((p) => p.label === name),
      'seat exists',
    )
    let p
    if (scope === 'private') {
      requireValue(!pool.test(tab(author.tab_id).label), 'author tab cannot be a pool')
      p = split(author.pane_id)
      store.bind(p.terminal_id, author.terminal_id)
    } else {
      const ws = author.workspace_id
      const plan = poolPlan(herdr('tab', 'list', '--workspace', ws).tabs)
      if (plan.label) {
        p = herdr(
          'tab',
          'create',
          '--workspace',
          ws,
          '--label',
          plan.label,
          '--cwd',
          process.cwd(),
          '--no-focus',
        ).root_pane
      } else {
        const first = panes().find((x) => x.tab_id === plan.tab)
        const layout = herdr('pane', 'layout', '--pane', first.pane_id).layout
        const area = (x) => x.rect.width * x.rect.height
        requireValue(layout.panes.length < 4, 'pool filled concurrently')
        p = split(layout.panes.sort((a, b) => area(b) - area(a))[0].pane_id)
      }
    }
    herdr('pane', 'rename', p.pane_id, name)
    return { name, pane: p.pane_id, tab: p.tab_id, terminal: p.terminal_id }
  }

  function split(id) {
    const rect = herdr('pane', 'layout', '--pane', id).layout.panes.find(
      (p) => p.pane_id === id,
    ).rect
    return herdr(
      'pane',
      'split',
      id,
      '--direction',
      rect.width > rect.height * 2 ? 'right' : 'down',
      '--cwd',
      process.cwd(),
      '--no-focus',
    ).pane
  }
  return { caller, resolve, assertReviewer, checkRelease, create, bind }
}
