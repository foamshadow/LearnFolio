import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
import { parse } from 'yaml'
import { z } from 'zod'

const text = z.string().regex(/\S/)
const dated = z.object({ title: text, date: z.iso.date() })

export const article = dated.extend({
  articleId: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: text,
  tags: z.array(text).min(1),
  draft: z.boolean(),
  source: text.optional(),
})

export const milestone = dated.extend({
  phase: text,
  summary: text,
  link: text.optional(),
})

// 与两个集合使用相同的单层目录。排除列表是 glob，文件名不能包含通配符。
function files(root: string, dir: string, suffix: string) {
  const folder = join(root, dir)
  if (!existsSync(folder)) return []
  if (!lstatSync(folder).isDirectory()) throw new Error(`content/${dir} 必须是本地目录`)
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.name.endsWith(suffix))
    .map((entry) => {
      const path = `${dir}/${entry.name}`
      if (!entry.isFile() || !/^[\p{L}\p{N}_-]+\.[a-z]+$/u.test(entry.name)) {
        throw new Error(`content/${path} 文件类型或文件名无效`)
      }
      return path
    })
}

function read<T>(root: string, path: string, schema: z.ZodType<T>): T {
  try {
    let raw = readFileSync(join(root, path), 'utf8')
    if (path.endsWith('.md')) {
      const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw)
      if (!header) throw new Error('缺少 YAML frontmatter')
      raw = header[1]!
    }
    return schema.parse(parse(raw))
  } catch (error) {
    throw new Error(`content/${path}: ${error}`, { cause: error })
  }
}

// 校验原始字段，避免 Markdown 解析器自动推导标题、摘要后掩盖漏填。
export function validateContent(directory: URL) {
  const root = resolve(fileURLToPath(directory))
  if (existsSync(root) && !lstatSync(root).isDirectory()) {
    throw new Error('content 必须是本地目录')
  }
  const ids = new Map<string, string[]>()
  const drafts: string[] = []
  for (const path of files(root, 'articles', '.md')) {
    const { articleId, draft } = read(root, path, article)
    const paths = ids.get(articleId) ?? []
    paths.push(path)
    ids.set(articleId, paths)
    if (draft) drafts.push(path)
  }
  for (const [id, paths] of ids) {
    if (paths.length > 1) throw new Error(`articleId ${id} 重复: ${paths.join(', ')}`)
  }
  for (const path of files(root, 'timeline', '.yml')) read(root, path, milestone)
  return drafts
}
