import { createHash } from 'node:crypto'
import { isAbsolute, join } from 'node:path'
import { mkdirSync, realpathSync, statSync, symlinkSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'

// Anchor configuration to the server socket, never to a checkout or a caller's cwd.
export function openStore(socket, initRoot) {
  const server = realpathSync(socket)
  const config = server + '.learnfolio-review'
  function configuredRoot() {
    try {
      return realpathSync(config)
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
      throw Error(
        'ENOENT: run init ABSOLUTE_ROOT or restore the original claim directory for ' +
          config +
          '; do not replace a dangling link until all old requests have stopped',
      )
    }
  }
  if (initRoot !== undefined) {
    if (!isAbsolute(initRoot)) throw Error('init requires an absolute directory')
    mkdirSync(initRoot, { recursive: true, mode: 0o700 })
    const root = realpathSync(initRoot)
    checkRoot(root)
    try {
      symlinkSync(root, config)
    } catch (e) {
      if (e.code !== 'EEXIST' || configuredRoot() !== root) throw e
    }
  }
  const root = configuredRoot()
  checkRoot(root)
  const key = createHash('sha256').update(server).digest('hex')
  const db = new DatabaseSync(join(root, key + '.sqlite'), { timeout: 5000 })
  db.exec(`
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, pane TEXT NOT NULL, terminal TEXT NOT NULL,
      active INTEGER NOT NULL, data TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS held_pane ON requests(pane) WHERE active=1;
    CREATE UNIQUE INDEX IF NOT EXISTS held_terminal ON requests(terminal) WHERE active=1;
    CREATE TABLE IF NOT EXISTS private_seats (terminal TEXT PRIMARY KEY, owner TEXT NOT NULL);
  `)

  function get(id) {
    const row = db.prepare('SELECT data FROM requests WHERE id=?').get(id)
    if (!row) throw Error('unknown request ' + id)
    return JSON.parse(row.data)
  }

  // Never hold a transaction across prompt delivery. A crash after "sending"
  // leaves a visible, exclusive claim even when the CLI returned no result.
  function exclusive(fn) {
    // Nested updates join the outer handoff transaction. Propagate errors for rollback.
    if (db.isTransaction) return fn()
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }

  function update(id, change) {
    return exclusive(() => {
      const record = get(id)
      if (!record.active) throw Error('request already released')
      change(record)
      db.prepare('UPDATE requests SET active=?,data=? WHERE id=?').run(
        Number(record.active),
        JSON.stringify(record),
        id,
      )
      return record
    })
  }

  return {
    root,
    get,
    update,
    exclusive,
    bindings: () => db.prepare('SELECT terminal, owner FROM private_seats ORDER BY terminal').all(),
    retire(bindings) {
      return exclusive(() => {
        const remove = db.prepare(`
          DELETE FROM private_seats WHERE terminal=? AND owner=?
          AND NOT EXISTS (SELECT 1 FROM requests WHERE terminal=? AND active=1)
        `)
        for (const { terminal, owner } of bindings) {
          if (remove.run(terminal, owner, terminal).changes !== 1)
            throw Error('binding missing, changed or actively claimed: ' + terminal)
        }
        return { retired: bindings }
      })
    },
    owner: (terminal) =>
      db.prepare('SELECT owner FROM private_seats WHERE terminal=?').get(terminal)?.owner,
    bind: (terminal, owner) =>
      db.prepare('INSERT INTO private_seats VALUES (?,?)').run(terminal, owner),
    list: () =>
      db
        .prepare('SELECT data FROM requests WHERE active=1')
        .all()
        .map((r) => JSON.parse(r.data)),
    reserve(record) {
      const { id, target } = record
      try {
        db.prepare('INSERT INTO requests VALUES (?,?,?,1,?)').run(
          id,
          target.pane,
          target.terminal,
          JSON.stringify(record),
        )
      } catch (e) {
        if (e.errstr === 'constraint failed') throw Error('seat already claimed')
        throw e
      }
    },
    close: () => db.close(),
  }
}

function checkRoot(root) {
  const s = statSync(root)
  if (!s.isDirectory() || s.uid !== process.getuid() || s.mode & 0o077) {
    throw Error('use a private, owner-only local directory (0700)')
  }
}
