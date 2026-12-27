import { computed, ref, type Ref } from 'vue'

export function useArticleFilter<T extends { tags: string[] }>(
  articles: Readonly<Ref<T[] | null | undefined>>,
) {
  const selectedTags = ref<string[]>([])
  // 选项始终来自完整列表，筛选到零篇后仍可逐个取消。
  const tags = computed(() => [...new Set(articles.value?.flatMap((article) => article.tags))])
  const filteredArticles = computed(() =>
    (articles.value ?? []).filter((article) =>
      selectedTags.value.every((tag) => article.tags.includes(tag)),
    ),
  )

  function toggleTag(tag: string) {
    const selected = selectedTags.value
    selectedTags.value = selected.includes(tag)
      ? selected.filter((item) => item !== tag)
      : [...selected, tag]
  }

  function reset() {
    selectedTags.value = []
  }

  return { tags, selectedTags, filteredArticles, toggleTag, reset }
}
