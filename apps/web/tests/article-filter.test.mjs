import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ref } from 'vue'
import { useArticleFilter } from '../app/composables/useArticleFilter.ts'

test('按交集筛选，零结果时保留标签，取消和重置恢复原顺序', () => {
  const articles = ref([
    { id: 'b', tags: ['工程文档', '验收', '验收'] },
    { id: 'a', tags: ['工程文档', '协作'] },
  ])
  const { tags, filteredArticles, toggleTag, reset } = useArticleFilter(articles)
  const ids = () => filteredArticles.value.map((article) => article.id)
  assert.deepEqual(ids(), ['b', 'a'])
  toggleTag('工程文档')
  toggleTag('验收')
  assert.deepEqual(ids(), ['b'])
  toggleTag('协作')
  assert.deepEqual(ids(), [])
  assert.deepEqual(tags.value, ['工程文档', '验收', '协作'])
  toggleTag('验收')
  assert.deepEqual(ids(), ['a'])
  reset()
  assert.deepEqual(ids(), ['b', 'a'])
})

test('数据到达和替换后重新计算，筛选状态按实例隔离', () => {
  const articles = ref()
  const first = useArticleFilter(articles)
  const second = useArticleFilter(articles)
  assert.deepEqual(first.tags.value, [])
  assert.deepEqual(first.filteredArticles.value, [])
  articles.value = [{ tags: ['Git'] }]
  first.toggleTag('Git')
  assert.equal(first.filteredArticles.value.length, 1)
  articles.value = [{ tags: ['Vue'] }]
  assert.deepEqual(first.filteredArticles.value, [])
  assert.deepEqual(second.filteredArticles.value, articles.value)
  first.reset()
  assert.deepEqual(first.filteredArticles.value, articles.value)
})
