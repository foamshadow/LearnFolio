<script setup lang="ts">
import styles from '~/assets/css/home.module.css'

const apiBase = import.meta.dev ? useRuntimeConfig().public.apiBase : undefined
useHead({ title: 'LearnFolio · 工程实践笔记' })
const { data: articles, error } = await useAsyncData('latest-articles', () =>
  queryCollection('articles')
    .where('draft', '=', false)
    .order('date', 'DESC')
    .order('articleId', 'DESC')
    .select('articleId', 'path', 'date', 'title', 'description')
    .limit(3)
    .all(),
)
</script>

<template>
  <UContainer class="w-full pb-12">
    <div class="grid items-center gap-6 py-10 md:grid-cols-2 md:gap-12 md:py-14">
      <div>
        <p
          class="mb-5 flex items-center gap-3 font-mono text-xs font-semibold tracking-widest text-emerald-700 dark:text-emerald-400"
        >
          <span class="h-px w-8 bg-current" />
          ENGINEERING NOTES
        </p>
        <h1 class="text-5xl font-bold tracking-tight text-highlighted lg:text-7xl">LearnFolio</h1>
        <p class="mt-6 text-2xl font-semibold text-highlighted sm:text-3xl">
          记录全栈开发的学习历程
        </p>
        <p class="mt-4 max-w-md leading-8 text-muted">
          从第一行代码到版本发布，记录我们遇到的问题、做过的取舍和验证过的解决方案。
        </p>
        <NuxtLink
          to="/timeline"
          class="mt-6 inline-flex items-center gap-2 font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >查看项目里程碑 <span aria-hidden="true">→</span></NuxtLink
        >
        <p v-if="apiBase" class="mt-8 text-xs text-muted">
          API base: <code>{{ apiBase }}</code>
        </p>
      </div>
      <div :class="styles.illustration" aria-hidden="true">
        <img src="~/assets/notebook.svg" width="440" height="360" alt="" />
      </div>
    </div>
    <section class="border-t border-default pt-8">
      <h2 class="text-2xl font-bold text-highlighted">最新文章</h2>
      <p v-if="error" class="py-6 text-error">文章加载失败，请刷新重试。</p>
      <div v-else-if="articles?.length" class="divide-y divide-default">
        <ArticlePreview
          v-for="article in articles"
          :key="article.articleId"
          :path="article.path"
          :title="article.title"
          :date="article.date"
          :description="article.description"
        />
      </div>
      <p v-else class="py-6 text-muted">还没有发布文章。</p>
    </section>
  </UContainer>
</template>
