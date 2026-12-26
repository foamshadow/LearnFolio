<script setup lang="ts">
const navigation = [
  { label: '首页', to: '/' },
  { label: '文章', to: '/articles' },
  { label: '时间线', to: '/timeline' },
  { label: '关于', to: '/about' },
]
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header class="border-b border-default">
      <UContainer class="flex flex-wrap items-center justify-between gap-x-2 gap-y-3 py-5">
        <NuxtLink
          to="/"
          class="flex items-center gap-2 text-xl font-bold tracking-tight text-highlighted"
        >
          <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path
              d="M2 6q7-2 12 2v20Q9 24 2 26zM30 6q-7-2-12 2v20q5-4 12-2z"
              fill="currentColor"
              class="text-emerald-700 dark:text-emerald-400"
            />
            <path d="M23 3h5v13l-2.5-2-2.5 2z" fill="currentColor" class="text-amber-400" />
          </svg>
          LearnFolio
        </NuxtLink>
        <SiteNav :items="navigation" class="order-last sm:order-none sm:ml-auto sm:mr-6" />
        <ThemePicker />
      </UContainer>
    </header>

    <main class="flex flex-1 flex-col">
      <slot />
    </main>

    <footer class="border-t border-default text-sm text-muted">
      <UContainer class="flex flex-wrap justify-between gap-2 py-6">
        <span>© LearnFolio</span>
        <span>工程实践笔记</span>
      </UContainer>
    </footer>
  </div>
</template>
