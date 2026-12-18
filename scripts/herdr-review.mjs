#!/usr/bin/env node
import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { inventory, prune } from './lib/review-inventory.mjs'
import { lifecycle } from './lib/review-lifecycle.mjs'
import { openStore } from './lib/review-store.mjs'
import { checkedAuthor, recheckAuthor, seats, requireValue } from './lib/review-seats.mjs'
import {
  run,
  subject,
  snapshot,
  reviewerKey,
  checkComment,
  checkCommit,
} from './lib/review-snapshot.mjs'

const usage = `node scripts/herdr-review.mjs
  workspace [--author-pane ID] | init ABSOLUTE_ROOT
  new shared|private NAME [--author-pane ID]
  bind NAME [--author-pane ID]
  send shared|private NAME HARNESS:MODEL commit|pr [NUMBER] [--author-pane ID]
  repeat ID commit|pr [NUMBER] [--author-pane ID]
  cleanup ID [--confirmed-stopped] [--author-pane ID]
  release ID --cleaned|--new-session TOKEN [--author-pane ID]
  release ID --confirmed-stopped [--author-pane ID]
  seats | retire TERMINAL OWNER_TERMINAL | prune [--apply]
  status [ID] | verify ID [COMMIT_SHA]
  ack ID | check ID | finish ID HARNESS:MODEL PASS|BLOCKED FINDINGS_OR_URL
  abort ID REASON
Without --author-pane the author defaults to the Herdr caller.`

function authorOption(args) {
  if (!args.length) return undefined
  requireValue(
    args.length === 2 &&
      args[0] === '--author-pane' &&
      /^[a-zA-Z0-9_-]+:p[a-zA-Z0-9_-]+$/.test(args[1]),
    usage,
  )
  return args[1]
}

function message(r) {
  const cli = 'node ' + "'" + fileURLToPath(import.meta.url).replaceAll("'", "'\\''") + "' "
  const { id, reviewer, expected } = r
  const review =
    r.object.kind === 'commit'
      ? `在给定工作树只读评审固定父提交与暂存树的完整差异，执行 git diff ${expected.parent} ${expected.tree}。检查所有改动，末参数填简明发现，阻塞项带证据。禁止改文件、提交或发布。`
      : `审查给定仓库的完整 PR、标题和描述。发评审前执行 ${cli}check ${id} 重新核对，成功后立即按 review-protocol 发 COMMENTED 摘要和正式状态评论。状态首行 REVIEW: PASS 或 REVIEW: BLOCKED，以下各行顶格独立写入：
target ${expected.head}
body-sha256: ${expected.hash}
request ${id}
末行 Reviewer: ${reviewer}。完成回执末参数为正式状态评论 URL。仅允许在本 PR 发评审，禁止改文件、改 PR 元数据或合并。`
  return `独立评审请求 ${id}。作者回传地址 ${JSON.stringify(r.author)}，通过本机请求记录回传，不向作者 pane 输入按键。
对象 ${JSON.stringify(r.object)} 快照 ${JSON.stringify(expected)}
确认自身署名为 ${reviewer}，先执行 ${cli}ack ${id} 核对快照并回一次 ACK，成功后同轮继续，不等回复。
${review}
完成时执行 ${cli}finish ${id} ${reviewer} <PASS|BLOCKED> '末参数'，结论二选一。遇对象不可读或漂移停止，不得通过。其他无法继续的异常用 ${cli}abort ${id} '原因'。不另派 agent。`
}

export function commands(store, herdr, io = { snapshot, checkComment, checkCommit }) {
  const seat = seats(herdr, store)
  const life = lifecycle(store, seat, herdr)
  function dispatch(scope, name, key, object, anchor, prior) {
    const authorPane = checkedAuthor(herdr, anchor)
    const author = {
      pane: authorPane.pane_id,
      terminal: authorPane.terminal_id,
      workspace: authorPane.workspace_id,
    }
    const target = seat.resolve(scope, name, authorPane)
    if (prior) {
      requireValue(
        isDeepStrictEqual(prior.author, author) &&
          isDeepStrictEqual(prior.target, target) &&
          isDeepStrictEqual(prior.object, object),
        'repeat requires the same author, reviewer and review object',
      )
    }
    const r = {
      ...(prior && { previous: prior.id }),
      id: randomUUID(),
      active: true,
      phase: 'reserved',
      created: new Date().toISOString(),
      author,
      target,
      scope,
      object,
      reviewer: reviewerKey(key, name),
      expected: io.snapshot(object),
    }
    const prompt = message(r)
    if (!prior) store.reserve(r)
    try {
      requireValue(
        isDeepStrictEqual(io.snapshot(object), r.expected),
        'snapshot changed before dispatch',
      )
      recheckAuthor(herdr, anchor, authorPane, 'dispatch')
      // PID, session and terminal guard against reused agent names and moved panes.
      requireValue(
        isDeepStrictEqual(seat.resolve(scope, name, authorPane), target),
        'seat changed before dispatch',
      )
      life.deliver(r, prior)
    } catch (e) {
      if (!prior && store.get(r.id).active)
        store.update(r.id, (row) => {
          requireValue(row.phase === 'reserved', 'claim changed')
          row.phase = 'unsent'
          row.active = false
        })
      throw e
    }
    try {
      herdr('agent', 'prompt', target.pane, prompt)
    } catch {
      throw Error('delivery unknown; inspect status ' + r.id + ' before recovery')
    }
    return store.get(r.id)
  }

  // Persist a terminal error even if capturing the new snapshot fails.
  function capture(r) {
    let actual
    try {
      actual = io.snapshot(r.object)
      requireValue(isDeepStrictEqual(actual, r.expected), 'snapshot drift')
      return actual
    } catch (e) {
      store.update(r.id, (row) => {
        requireValue(!row.cleanup && !row.result, 'request ended')
        row.result = { verdict: 'ABORTED', actual: actual ?? null, detail: e.message }
        row.phase = 'aborted'
      })
      throw e
    }
  }

  function respond(action, id, key, verdict, detail) {
    const r = store.get(id)
    requireValue(r.active && !r.cleanup && !r.result, 'request ended')
    seat.assertReviewer(r.target)
    if (action === 'abort') {
      requireValue(key, 'reason required')
      return store.update(id, (row) => {
        requireValue(!row.cleanup && !row.result, 'request ended')
        row.phase = 'aborted'
        row.result = { verdict: 'ABORTED', detail: key }
      })
    }
    const phase = action === 'ack' ? 'sending' : 'acknowledged'
    requireValue(r.phase === phase, 'unexpected phase')
    if (action === 'finish') {
      requireValue(
        key === r.reviewer &&
          reviewerKey(key, r.target.name) &&
          ['PASS', 'BLOCKED'].includes(verdict) &&
          detail?.trim(),
        'invalid receipt',
      )
      if (r.object.kind === 'pr') io.checkComment(r, verdict, detail)
    }
    const actual = capture(r)
    if (action === 'check') return actual
    return store.update(id, (row) => {
      requireValue(row.phase === phase, 'request changed')
      if (action === 'ack') {
        row.phase = 'acknowledged'
        row.ack = { id, actual, at: new Date().toISOString() }
      } else {
        row.phase = 'finished'
        row.result = { id, actual, reviewer: key, verdict, detail, at: new Date().toISOString() }
      }
    })
  }

  function verify(id, sha) {
    const r = store.get(id)
    requireValue(r.result?.verdict === 'PASS' && r.ack?.id === id, 'no passing receipt')
    if (sha) {
      requireValue(r.object.kind === 'commit', 'unexpected commit SHA')
      return io.checkCommit(r, sha)
    }
    requireValue(
      isDeepStrictEqual(io.snapshot(r.object), r.expected),
      'snapshot drift: repeat review',
    )
    if (r.object.kind === 'pr') io.checkComment(r, 'PASS', r.result.detail)
    return r.result
  }

  return function execute(action, ...args) {
    const index = args.indexOf('--author-pane')
    let anchor
    if (index !== -1) {
      requireValue(['new', 'bind', 'send', 'repeat', 'cleanup', 'release'].includes(action), usage)
      anchor = authorOption(args.splice(index))
    }
    const [id, param, key, kind, number] = args
    switch (action) {
      case 'init':
        return { root: store.root }
      case 'new':
        requireValue(args.length === 2, usage)
        return store.exclusive(() => seat.create(id, param, anchor))
      case 'bind':
        requireValue(args.length === 1, usage)
        return seat.bind(id, anchor)
      case 'seats':
        requireValue(!args.length, usage)
        return inventory(herdr, store)
      case 'retire':
        requireValue(args.length === 2 && id && param, usage)
        return store.retire([{ terminal: id, owner: param }])
      case 'prune':
        requireValue(!args.length || (args.length === 1 && id === '--apply'), usage)
        return prune(herdr, store, id === '--apply')
      case 'status':
        return id ? store.get(id) : store.list()
      case 'send':
        requireValue(args.length === (kind === 'pr' ? 5 : 4), usage)
        return dispatch(id, param, key, subject(kind, number), anchor)
      case 'ack':
      case 'check':
      case 'abort':
      case 'finish':
        return respond(action, ...args)
      case 'verify':
        return verify(id, param)
      case 'repeat': {
        requireValue(args.length === (param === 'pr' ? 3 : 2), usage)
        const prior = life.previous(id)
        return dispatch(
          prior.scope,
          prior.target.name,
          prior.reviewer,
          subject(param, key),
          anchor,
          prior,
        )
      }
      case 'cleanup':
        requireValue(
          args.length === 1 || (args.length === 2 && param === '--confirmed-stopped'),
          usage,
        )
        return life.cleanup(id, param === '--confirmed-stopped', anchor)
      case 'release':
        requireValue(
          param === '--confirmed-stopped'
            ? args.length === 2
            : args.length === 3 && ['--cleaned', '--new-session'].includes(param) && key,
          usage,
        )
        return life.release(id, param, key, anchor)
      default:
        throw Error(usage)
    }
  }
}

function main([action, ...args]) {
  if (!action || action === '--help') return console.log(usage)
  requireValue(process.env.HERDR_ENV === '1', 'not inside Herdr')
  const socket = run('herdr', ['status', 'server']).match(/^socket: (\/.+)$/m)?.[1]
  requireValue(socket, 'no local Herdr server socket')
  if (action === 'init') requireValue(args.length === 1, usage)
  const herdr = (...argv) => JSON.parse(run('herdr', argv)).result
  if (action === 'workspace') {
    const p = checkedAuthor(herdr, authorOption(args))
    return console.log(
      JSON.stringify({
        workspace: p.workspace_id,
        tab: p.tab_id,
        pane: p.pane_id,
        terminal: p.terminal_id,
        cwd: p.foreground_cwd || p.cwd,
      }),
    )
  }
  const store = openStore(socket, action === 'init' ? args[0] : undefined)
  try {
    console.log(JSON.stringify(commands(store, herdr)(action, ...args), null, 2))
  } finally {
    store.close()
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2))
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  }
}
