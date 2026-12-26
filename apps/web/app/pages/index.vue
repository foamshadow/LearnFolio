<script setup lang="ts">
import styles from '~/assets/css/home.module.css'

const apiBase = import.meta.dev ? useRuntimeConfig().public.apiBase : undefined
useHead({ title: 'LearnFolio · 工程实践笔记' })
</script>

<template>
  <UContainer class="grid w-full flex-1 items-center gap-6 py-10 md:grid-cols-2 md:gap-12 md:py-20">
    <div>
      <p
        class="mb-5 flex items-center gap-3 font-mono text-xs font-semibold tracking-widest text-emerald-700 dark:text-emerald-400"
      >
        <span class="h-px w-8 bg-current" />
        ENGINEERING NOTES
      </p>
      <h1 class="text-5xl font-bold tracking-tight text-highlighted lg:text-7xl">LearnFolio</h1>
      <p class="mt-6 text-2xl font-semibold text-highlighted sm:text-3xl">记录全栈开发的学习历程</p>
      <p class="mt-4 max-w-md leading-8 text-muted">
        从第一行代码到版本发布，记录我们遇到的问题、做过的取舍和验证过的解决方案。
      </p>
      <p v-if="apiBase" class="mt-8 text-xs text-muted">
        API base: <code>{{ apiBase }}</code>
      </p>
    </div>
    <div :class="styles.illustration" aria-hidden="true">
      <img src="~/assets/notebook.svg" width="440" height="360" alt="" />
    </div>
  </UContainer>
</template>
