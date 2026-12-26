import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { validateContent } from '../content-schema.ts'

const post = `---
articleId: sample
title: 一篇文章
date: 2024-02-29
description: 说明
tags: [Git]
draft: false
---
正文`

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'learnfolio-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'articles'))
  mkdirSync(join(root, 'timeline'))
  return {
    write: (name, value) => writeFileSync(join(root, name), value),
    check: () => validateContent(pathToFileURL(root)),
  }
}

test('只排除草稿，改标题与文件名不改变 ID，草稿仍参与查重', (t) => {
  const { write, check } = fixture(t)
  write('articles/a.md', post)
  write('articles/b.md', post.replace('sample', 'other').replace('false', 'true'))
  assert.deepEqual(check(), ['articles/b.md'])
  write('articles/b.md', post.replace('一篇文章', '新标题').replace('false', 'true'))
  assert.throws(check, /sample.*a\.md.*b\.md/)
})

test('在推导标题前拒绝缺字段、字符串布尔值和无效日期', (t) => {
  const { write, check } = fixture(t)
  for (const [field, invalid] of [
    ['title', post.replace('title: 一篇文章', '')],
    ['draft', post.replace('false', '"false"')],
    ['date', post.replace('2024', '2025')],
  ]) {
    write('articles/a.md', invalid)
    assert.throws(check, new RegExp(`articles/a.md.*${field}`, 's'))
  }
})

test('里程碑独立校验日期与必填字段', (t) => {
  const { write, check } = fixture(t)
  const item = 'title: 建仓\ndate: 2026-11-13\nphase: Phase 0\nsummary: 初始化'
  write('timeline/start.yml', item)
  assert.deepEqual(check(), [])
  write('timeline/start.yml', item.replace('11-13', '11-31'))
  assert.throws(check, /start\.yml.*date/s)
  write('timeline/start.yml', item.replace('summary: 初始化', ''))
  assert.throws(check, /start\.yml.*summary/s)
})
