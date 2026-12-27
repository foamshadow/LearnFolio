import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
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
import { test } from 'node:test'

const web = resolve(import.meta.dirname, '..')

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
  return (page) => {
    const html = readFileSync(join(root, '.output/public', page, 'index.html'), 'utf8')
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]
    assert.ok(main, page)
    return main
  }
}

test('首页按日期和同日 ID 倒序取三篇公开文章，时间线按日期倒序', (t) => {
  const files = {}
  for (const [id, day] of [
    ['a', 12],
    ['b', 12],
    ['c', 11],
    ['d', 10],
    ['e', 13],
  ]) {
    files[`articles/${id}.md`] = `---
articleId: ${id}
title: 文章-${id}
date: '2026-01-${day}'
tags: [${id === 'e' ? '草稿标签' : 'Git'}]
description: 示例
draft: ${id === 'e'}
---
正文`
  }
  for (const day of [11, 12]) {
    files[`timeline/${day}.yml`] = `title: 事件-${day}
date: '2026-01-${day}'
phase: Phase 0
summary: 示例`
  }
  const page = render(t, files)
  assert.deepEqual(page('').match(/文章-[a-e]/g), ['文章-b', '文章-a', '文章-c'])
  const list = page('articles')
  assert.deepEqual(list.match(/文章-[a-e]/g), ['文章-b', '文章-a', '文章-c', '文章-d'])
  assert.doesNotMatch(list, /草稿标签/)
  assert.match(list, /#Git/)
  assert.deepEqual(page('timeline').match(/事件-\d+/g), ['事件-12', '事件-11'])
})

test('两个集合都为空时提示暂无内容', (t) => {
  const page = render(t, {})
  assert.match(page(''), /还没有发布文章/)
  assert.match(page('articles'), /还没有发布文章/)
  assert.match(page('timeline'), /还没有记录里程碑/)
})
