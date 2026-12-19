import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../learn-finalize.sh', import.meta.url))
const repo = { full_name: 'test/learn' }
export const branch = 'learn/spec-0002-t1-batch-1'
export const feature = 'feat/spec-0002-t1-ui'
export function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'learn-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const env = {
    ...process.env,
    PATH: dir + ':' + process.env.PATH,
    HOME: dir,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_COUNT: '0',
    MOCK: dir,
  }
  let cwd = join(dir, 'work')
  const run = (...args) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', env, stdio: 'pipe' }).trim()
  execFileSync('git', ['init', '--bare', '-q', join(dir, 'origin')], { env })
  execFileSync('git', ['init', '-q', '-b', 'dev', cwd], { env })
  run('config', 'user.name', 'fixture')
  run('config', 'user.email', 'fixture@example.invalid')
  run('remote', 'add', 'origin', join(dir, 'origin'))
  const write = (path, s) => writeFileSync(join(cwd, path), s)
  write('product', 'base')
  run('add', 'product')
  run('commit', '-qm', 'base')
  const beforePilot = run('rev-parse', 'HEAD')
  run('switch', '-qc', 'feat/spec-0004-t3-learn-pilot-rules')
  run('commit', '--allow-empty', '-qm', 'enable pilot')
  run('switch', '-q', 'dev')
  run(
    'merge',
    '--no-ff',
    '-qm',
    '合并 spec-0004-t3 learn-pilot-rules：启用学习分支 (#123)',
    'feat/spec-0004-t3-learn-pilot-rules',
  )
  const base = run('rev-parse', 'HEAD')
  run('branch', branch)
  function change(text) {
    write('product', text)
    run('commit', '-qam', text)
    return run('rev-parse', 'HEAD')
  }
  run('switch', '-qc', feature)
  const opening = change('reference')
  run('switch', '-q', 'dev')
  const dev = change('new dev')
  const batch = {
    task: 'spec-0002-t1',
    batch: 1,
    state: 'open',
    base,
    maintainer: 'foamshadow',
    reference: { branch: feature, opening, previous: [], pr: 20 },
    members: [],
  }
  const api = {
    'pulls/20': {
      head: { repo, ref: feature, sha: opening },
      base: { ref: 'dev' },
      body: 'Feat-Base: ' + base,
    },
  }
  function member(author, pr, from = base) {
    const ref = branch + '-' + author.toLowerCase()
    const note = 'docs/learning/' + author + '/spec-0002-t1-batch-1.md'
    run('switch', '-qC', ref, from)
    mkdirSync(join(cwd, 'docs/learning', author), { recursive: true })
    write('product', 'student ' + author + ' #' + pr)
    write('added', 'student')
    write(note, 'notes ' + author)
    run('add', '.')
    run('commit', '-qm', 'independent ' + author, '-m', 'Assisted-by: none')
    const head = run('rev-parse', 'HEAD')
    const entry = { author, pr, head, note, branch: ref, state: 'reviewed' }
    batch.members.push(entry)
    const title = '评审 ' + ref.replace('/', ' ') + '：学习实现'
    const body = 'Learn-Issue: #9\nAssisted-by: none\n'
    const hash = createHash('sha256')
      .update(title + '\n' + body)
      .digest('hex')
    api['pulls/' + pr] = {
      number: pr,
      state: 'open',
      draft: true,
      merged: false,
      title,
      body,
      base: { repo, ref: branch },
      head: { repo, ref, sha: head },
    }
    api['issues/' + pr + '/comments'] = [
      [
        {
          body:
            'REVIEW: PASS\ntarget ' + head + '\nbody-sha256: ' + hash + '\nReviewer: Pi:glm-5.4',
        },
      ],
    ]
    run('switch', '-q', branch)
    run('push', '-q', 'origin', ref)
    return entry
  }
  run('push', '-q', 'origin', '--all')
  const first = member('DevLMax28', 1)
  writeFileSync(
    join(dir, 'gh'),
    `#!/usr/bin/env node
const fs=require('node:fs')
const [cmd,path]=process.argv.slice(2)
if(cmd==='repo')console.log('test/learn')
else{
 const file=process.env.MOCK+'/api'
 const data=JSON.parse(fs.readFileSync(file))
 if(path==='repos/test/learn/pulls/42/merge'){
   const expected=['--method','PUT','-f','sha='+data.aggregate.headRefOid,'-f','merge_method=merge']
   require('node:assert/strict').deepEqual(process.argv.slice(4),expected)
   const git=(...args)=>require('node:child_process').execFileSync('git',args,{encoding:'utf8'}).trim()
   if(!git('--git-dir='+process.env.MOCK+'/origin','branch','--list','backup/learn-*'))throw Error('no backup')
   git('push','origin',data.landing+':refs/heads/dev')
   console.log(JSON.stringify({merged:true,sha:data.landing}))
   process.exit(0)
 }
 const value=cmd==='pr' && path==='view' ? data.aggregate :
   path==='--paginate' ? data.comments : data[path.replace('repos/test/learn/','')]
 if(!value)throw Error('unexpected request '+path)
 console.log(JSON.stringify(value))
}
`,
    { mode: 0o755 },
  )
  const head = () => run('rev-parse', 'HEAD')
  function invoke(pr, ...args) {
    api['issues/9'] = { state: 'open', body: JSON.stringify(batch) }
    writeFileSync(join(dir, 'api'), JSON.stringify(api))
    return spawnSync(cli, [String(pr), ...args], { cwd, env, encoding: 'utf8' })
  }
  function ok(...args) {
    const res = invoke(...args)
    assert.equal(res.status, 0, res.stderr)
    return JSON.parse(res.stdout)
  }
  function reject(pattern, ...args) {
    const original = head()
    const res = invoke(...args)
    assert.notEqual(res.status, 0)
    assert.match(res.stderr, pattern)
    assert.equal(head(), original)
    assert.equal(run('status', '--porcelain'), '')
    assert.equal(run('worktree', 'list', '--porcelain').match(/^worktree /gm).length, 1)
  }
  return {
    freshClone(source = branch) {
      cwd = join(dir, 'fresh')
      execFileSync(
        'git',
        [
          'clone',
          '-q',
          '--single-branch',
          '--branch',
          source,
          'file://' + join(dir, 'origin'),
          cwd,
        ],
        { env },
      )
      run('config', 'user.name', 'fixture')
      run('config', 'user.email', 'fixture@example.invalid')
    },
    dir,
    env,
    api,
    batch,
    base,
    beforePilot,
    first,
    run,
    member,
    ok,
    reject,
    head,
    cwd,
    opening,
    dev,
    change,
    write,
    invoke,
  }
}
