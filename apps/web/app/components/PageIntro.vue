<script setup lang="ts">
defineProps<{ title: string; label: string }>()
</script>

<template>
  <header class="mb-10 border-b border-default pb-8">
    <p
      class="mb-4 flex items-center gap-3 font-mono text-xs font-semibold tracking-widest text-emerald-700 dark:text-emerald-400"
    >
      <span class="h-px w-8 bg-current" />{{ label }}
    </p>
    <h1 class="text-4xl font-bold tracking-tight text-highlighted sm:text-5xl">{{ title }}</h1>
    <p class="mt-5 leading-8 text-muted"><slot /></p>
  </header>
</template>
