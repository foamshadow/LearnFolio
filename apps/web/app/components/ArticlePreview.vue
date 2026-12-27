<script setup lang="ts">
defineProps<{ path: string; date: string; title: string; description: string }>()
</script>

<template>
  <article class="grid gap-3 py-6 md:grid-cols-[9rem_1fr]">
    <time :datetime="date" class="font-mono text-sm leading-7 text-muted">{{ date }}</time>
    <div>
      <h3 class="text-xl font-semibold text-highlighted">
        <NuxtLink
          :to="path"
          class="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >{{ title }}</NuxtLink
        >
      </h3>
      <p class="mt-2 max-w-2xl leading-7 text-muted">{{ description }}</p>
      <slot />
    </div>
  </article>
</template>
