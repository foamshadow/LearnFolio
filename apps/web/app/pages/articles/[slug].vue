<script setup lang="ts">
import styles from '~/assets/css/article.module.css'

const slug = useRoute().params.slug
const { data: article, error } = await useAsyncData(`article:${slug}`, () =>
  queryCollection('articles').path(`/articles/${slug}`).where('draft', '=', false).first(),
)

// 服务端直接返回 404，站内跳转则需 fatal 才能进入全局错误页。
if (error.value) throw createError({ status: 500, fatal: true, cause: error.value })
if (!article.value) throw createError({ status: 404, fatal: import.meta.client })

const body = useTemplateRef('body')
const links = computed(() => article.value?.body.toc?.links ?? [])
const { sections, activeId, selectSection } = useArticleToc(body, links)

useHead({ title: `${article.value.title} · LearnFolio` })
</script>

<template>
  <UContainer
    v-if="article"
    class="w-full max-w-3xl py-8 sm:py-12"
    :class="{ 'lg:max-w-6xl': sections.length }"
  >
    <NuxtLink
      to="/articles"
      class="inline-flex items-center gap-2 py-2 text-sm font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400"
    >
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path
          d="M14 8H2m5-5L2 8l5 5"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      返回文章列表
    </NuxtLink>
    <article class="mt-6 wrap-anywhere">
      <header class="border-b border-default pb-7">
        <h1
          class="max-w-4xl text-3xl leading-snug font-bold tracking-tight text-balance text-highlighted sm:text-4xl"
        >
          {{ article.title }}
        </h1>
        <p class="mt-4 max-w-3xl text-base leading-8 text-muted sm:text-lg">
          {{ article.description }}
        </p>
        <div class="mt-5 flex flex-wrap items-baseline gap-x-5 gap-y-2 text-sm">
          <time class="font-mono text-muted" :datetime="article.date">{{ article.date }}</time>
          <ArticleTags :tags="article.tags" />
        </div>
      </header>
      <div
        class="lg:pt-8"
        :class="{ 'lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-14': sections.length }"
      >
        <ArticleToc
          v-if="sections.length"
          :sections="sections"
          :active-id="activeId"
          @select="selectSection"
        />
        <div ref="body" class="min-w-0 pt-6 lg:col-start-1 lg:row-start-1 lg:pt-0">
          <ContentRenderer :value="article" :class="styles.prose" />
        </div>
      </div>
    </article>
  </UContainer>
</template>
