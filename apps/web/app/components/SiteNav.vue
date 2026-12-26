<script setup lang="ts">
defineProps<{
  items: { label: string; to: string }[]
}>()
</script>

<template>
  <nav aria-label="主导航" class="flex w-full justify-between gap-3 sm:w-auto sm:gap-8">
    <NuxtLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      class="border-b-2 py-2 text-sm font-medium transition-colors hover:text-highlighted aria-[current=page]:border-emerald-600 aria-[current=page]:text-highlighted border-transparent text-muted"
    >
      {{ item.label }}
    </NuxtLink>
  </nav>
</template>
