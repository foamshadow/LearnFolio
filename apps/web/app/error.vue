<script setup lang="ts">
import type { NuxtError } from '#app'

const { error } = defineProps<{ error: NuxtError }>()
const status = error.status ?? 500
const missing = status === 404
const title = missing ? '找不到这一页' : '页面暂时无法加载'

useHead({ title: `${status} · ${title} · LearnFolio` })
</script>

<template>
  <main class="grid min-h-dvh place-items-center bg-default px-5 py-12 text-center">
    <div>
      <p class="font-mono text-8xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400">
        {{ status }}
      </p>
      <h1 class="mt-5 text-2xl font-semibold text-highlighted">{{ title }}</h1>
      <p class="mt-3 text-muted">
        {{ missing ? '请检查网址是否正确。' : '请稍后重试。' }}
      </p>
      <!-- 完整加载首页，客户端脚本异常时也能离开错误页。 -->
      <a
        href="/"
        class="mt-8 inline-flex items-center gap-2 rounded-lg bg-inverted px-5 py-3 font-medium text-inverted hover:opacity-85 focus-visible:outline-2 focus-visible:outline-emerald-600 focus-visible:outline-offset-4"
      >
        <span aria-hidden="true">←</span>
        返回首页
      </a>
    </div>
  </main>
</template>
