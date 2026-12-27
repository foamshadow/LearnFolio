import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { test } from 'node:test'

const web = resolve(import.meta.dirname, '..')

function main(html, path) {
  const content = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]
  assert.ok(content, path)
  return content.replace(/<!--.*?-->/gs, '')
}

function render(t, files) {
  // 每份样例独立构建，避免上一份的内容索引或预渲染产物影响判断。
  const root = mkdtempSync(join(tmpdir(), 'learnfolio-pages-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const file of [
    'app',
    'package.json',
    'tsconfig.json',
    'content-schema.ts',
    'content.config.ts',
  ]) {
    cpSync(join(web, file), join(root, file), { recursive: true })
  }
  symlinkSync(join(web, 'node_modules'), join(root, 'node_modules'), 'junction')
  for (const name of ['articles', 'timeline'])
    mkdirSync(join(root, 'content', name), { recursive: true })
  for (const [name, body] of Object.entries(files)) writeFileSync(join(root, 'content', name), body)
  cpSync(join(web, 'nuxt.config.ts'), join(root, 'base.config.ts'))
  writeFileSync(
    join(root, 'nuxt.config.ts'),
    `import base from './base.config'
export default defineNuxtConfig({
  ...base,
  nitro: { prerender: { routes: ['/', '/timeline', '/articles'], crawlLinks: false } }
})`,
  )
  execFileSync(process.execPath, [join(web, 'node_modules/nuxt/bin/nuxt.mjs'), 'build'], {
    cwd: root,
  })
  function page(path) {
    return main(readFileSync(join(root, '.output/public', path, 'index.html'), 'utf8'), path)
  }
  return { page, root }
}

// 用生产服务检查真实状态码。临时目录隔离内容库，端口由系统分配。
async function preview(t, root) {
  const server = spawn(process.execPath, ['.output/server/index.mjs'], {
    cwd: root,
    env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
    timeout: 30000,
  })
  const closed = once(server, 'close')
  t.after(async () => {
    server.kill()
    await closed
  })
  for await (const line of createInterface({ input: server.stdout })) {
    const origin = line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
    if (!origin) continue
    return async (slug, status = 200) => {
      const path = `/articles/${slug}`
      const response = await fetch(origin + path, {
        headers: { accept: 'text/html' },
        redirect: 'manual',
      })
      assert.equal(response.status, status, path)
      return main(await response.text(), path)
    }
  }
  assert.fail('生产预览未启动')
}

test('首页和列表按日期和同日 ID 倒序链接公开文章，时间线按日期倒序', async (t) => {
  const files = {}
  for (const [id, day] of [
    ['a', 12],
    ['b', 12],
    ['c', 11],
    ['d', 10],
    ['e', 13],
  ]) {
    files[`articles/${id}.md`] = `---
articleId: article-${id}
title: 文章-${id}
date: '2026-01-${day}'
tags: [${id === 'e' ? '草稿标签' : 'Git'}]
description: 示例
draft: ${id === 'e'}
---
正文-${id}`
  }
  files['articles/b.md'] += `

## 准备

**示例正文**

### 验证

~~~ts
const count: number = 1
~~~

### 验证
`
  for (const day of [11, 12]) {
    files[`timeline/${day}.yml`] = `title: 事件-${day}
date: '2026-01-${day}'
phase: Phase 0
summary: 示例`
  }
  const { page, root } = render(t, files)
  const links = (html) => [...html.matchAll(/href="\/articles\/([^"]+)"/g)].map((m) => m[1])
  assert.deepEqual(page('').match(/文章-[a-e]/g), ['文章-b', '文章-a', '文章-c'])
  assert.deepEqual(links(page('')), ['b', 'a', 'c'])
  const list = page('articles')
  assert.deepEqual(links(list), ['b', 'a', 'c', 'd'])
  assert.deepEqual(list.match(/文章-[a-e]/g), ['文章-b', '文章-a', '文章-c', '文章-d'])
  assert.doesNotMatch(list, /草稿标签/)
  assert.match(list, /#Git/)
  assert.deepEqual(page('timeline').match(/事件-\d+/g), ['事件-12', '事件-11'])

  await t.test('详情渲染 Markdown、高亮和目录，草稿及未知地址返回 404', async (t) => {
    const article = await preview(t, root)
    const detail = await article('b')
    assert.match(detail, /<h1\b[^>]*>文章-b<\/h1>/)
    assert.match(detail, /href="\/articles"[^>]*>.*?返回文章列表/s)
    assert.match(detail, /<strong\b[^>]*>示例正文<\/strong>/)
    assert.match(detail, /<pre\b[^>]*language-ts[^>]*shiki[^>]*>.*?<span\b[^>]*>const<\/span>/s)
    const toc = detail.match(/<nav\b[^>]*aria-label="本文目录"[^>]*>(.*?)<\/nav>/s)?.[1]
    assert.ok(toc)
    const ids = [...detail.matchAll(/<h[23]\b[^>]*id="([^"]+)"/g)].map((m) => m[1])
    assert.equal(new Set(ids).size, 3)
    assert.deepEqual(
      [...toc.matchAll(/href="#([^"]+)"/g)].map((m) => decodeURIComponent(m[1])),
      ids,
    )
    const plain = await article('a')
    assert.match(plain, /正文-a/)
    assert.doesNotMatch(plain, /本文目录/)
    for (const slug of ['e', 'missing']) {
      const error = await article(slug, 404)
      assert.match(error, /找不到这一页/)
      assert.doesNotMatch(error, /正文-e/)
    }
  })
})

test('两个集合都为空时提示暂无内容', (t) => {
  const { page } = render(t, {})
  assert.match(page(''), /还没有发布文章/)
  assert.match(page('articles'), /还没有发布文章/)
  assert.match(page('timeline'), /还没有记录里程碑/)
})
