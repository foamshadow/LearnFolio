<script setup lang="ts">
useHead({ title: '文章 · LearnFolio' })

const { data: articles, error } = await useAsyncData('published-articles', () =>
  queryCollection('articles')
    .where('draft', '=', false)
    .order('date', 'DESC')
    .order('articleId', 'DESC')
    .select('articleId', 'date', 'title', 'description', 'tags')
    .all(),
)

const { tags, selectedTags, filteredArticles, toggleTag, reset } = useArticleFilter(articles)
</script>

<template>
  <UContainer class="w-full max-w-4xl py-12 sm:py-16">
    <PageIntro title="文章" label="ARTICLES">
      从团队协作到持续集成，记录开发 LearnFolio 时遇到的问题和解决过程。
    </PageIntro>
    <p v-if="error" class="text-error">文章加载失败，请刷新重试。</p>
    <p v-else-if="!articles?.length" class="text-muted">还没有发布文章。</p>
    <template v-else>
      <fieldset class="min-w-0">
        <legend class="mb-3 text-sm text-muted">按标签筛选，文章需包含所有选中的标签</legend>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="tag in [null, ...tags]"
            :key="tag ?? ''"
            type="button"
            :aria-pressed="tag === null ? !selectedTags.length : selectedTags.includes(tag)"
            class="min-h-10 max-w-full cursor-pointer rounded-full border border-default px-4 py-2 text-sm font-medium wrap-anywhere hover:border-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:border-emerald-800 aria-pressed:bg-emerald-800 aria-pressed:text-white dark:aria-pressed:border-emerald-300 dark:aria-pressed:bg-emerald-300 dark:aria-pressed:text-emerald-950"
            @click="tag === null ? reset() : toggleTag(tag)"
          >
            {{ tag ?? '全部' }}
          </button>
        </div>
      </fieldset>
      <section class="mt-8">
        <h2
          class="border-b border-default pb-3 text-sm text-muted"
          aria-live="polite"
          aria-atomic="true"
        >
          共 {{ filteredArticles.length }} 篇文章
        </h2>
        <div v-if="filteredArticles.length" class="divide-y divide-default">
          <ArticlePreview
            v-for="article in filteredArticles"
            :key="article.articleId"
            :date="article.date"
            :title="article.title"
            :description="article.description"
          >
            <ul
              class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-emerald-700 dark:text-emerald-400"
              aria-label="文章标签"
            >
              <li v-for="tag in new Set(article.tags)" :key="tag" class="wrap-anywhere">
                #{{ tag }}
              </li>
            </ul>
          </ArticlePreview>
        </div>
        <div v-else class="py-10">
          <p>没有同时包含这些标签的文章。</p>
          <button
            type="button"
            class="mt-3 cursor-pointer font-semibold text-emerald-700 underline underline-offset-4 dark:text-emerald-400"
            @click="reset"
          >
            清空筛选
          </button>
        </div>
      </section>
    </template>
  </UContainer>
</template>
