<script setup lang="ts">
defineProps<{ tags: string[] }>()
</script>

<template>
  <ul
    class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-emerald-700 dark:text-emerald-400"
    aria-label="文章标签"
  >
    <li v-for="tag in new Set(tags)" :key="tag" class="wrap-anywhere">#{{ tag }}</li>
  </ul>
</template>
