<script setup lang="ts">
useHead({ title: '时间线 · LearnFolio' })
const { data: milestones, error } = await useAsyncData('milestones', () =>
  queryCollection('timeline').order('date', 'DESC').order('id', 'ASC').all(),
)
</script>

<template>
  <UContainer class="w-full max-w-3xl py-12 sm:py-16">
    <PageIntro title="项目时间线" label="MILESTONES"
      >从最近的里程碑往回看，了解 LearnFolio 每一步解决了什么问题。</PageIntro
    >
    <p v-if="error" class="text-error">里程碑加载失败，请刷新重试。</p>
    <ol v-else-if="milestones?.length" class="ml-2">
      <li
        v-for="item in milestones"
        :key="item.id"
        class="relative border-l border-default pb-10 pl-7 last:border-transparent last:pb-0"
      >
        <span
          aria-hidden="true"
          class="absolute top-1 -left-1.5 size-3 rounded-full bg-emerald-600 ring-4 ring-default dark:bg-emerald-400"
        />
        <p class="flex flex-wrap gap-4 font-mono text-sm text-muted">
          <time :datetime="item.date">{{ item.date }}</time>
          <span class="text-emerald-700 dark:text-emerald-400">{{ item.phase }}</span>
        </p>
        <h2 class="mt-2 text-xl font-semibold text-highlighted">{{ item.title }}</h2>
        <p class="mt-2 leading-7 text-muted">{{ item.summary }}</p>
        <NuxtLink
          v-if="item.link"
          :to="item.link"
          class="mt-2 inline-block underline underline-offset-4"
          >相关资料</NuxtLink
        >
      </li>
    </ol>
    <p v-else class="text-muted">还没有记录里程碑。</p>
  </UContainer>
</template>
