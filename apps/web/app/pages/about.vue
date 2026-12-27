<script setup lang="ts">
useHead({ title: '关于 · LearnFolio' })
</script>
<template>
  <UContainer class="w-full max-w-3xl py-12 sm:py-16">
    <PageIntro title="关于 LearnFolio" label="ABOUT"
      >我们一起开发这个网站，也用它记录学习全栈开发的过程。</PageIntro
    >
    <section>
      <h2 class="text-2xl font-bold text-highlighted">我们写什么</h2>
      <p class="mt-4 leading-8">
        一次检查全绿，为什么规格书里还漏了一项？团队做过的决定，几个月后去哪里找？我们从开发时遇到的具体问题写起，讲清当时的选择，以及后来怎样验证它。
      </p>
      <NuxtLink
        to="/timeline"
        class="mt-4 inline-block font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
        >回顾项目里程碑 →</NuxtLink
      >
    </section>
    <section class="mt-12">
      <h2 class="text-2xl font-bold text-highlighted">技术栈</h2>
      <dl class="mt-3 divide-y divide-default">
        <div class="grid gap-2 py-5 sm:grid-cols-[8rem_1fr]">
          <dt class="font-semibold">页面</dt>
          <dd class="leading-7 text-muted">
            用 Nuxt 和 Vue 组织页面与组件，搭配 Nuxt UI 和 Tailwind CSS 实现布局与明暗主题。
          </dd>
        </div>
        <div class="grid gap-2 py-5 sm:grid-cols-[8rem_1fr]">
          <dt class="font-semibold">内容</dt>
          <dd class="leading-7 text-muted">
            文章用 Markdown 编写，里程碑用 YAML 记录。Nuxt Content 把两类文件整理成可查询的集合。
          </dd>
        </div>
        <div class="grid gap-2 py-5 sm:grid-cols-[8rem_1fr]">
          <dt class="font-semibold">服务与接口</dt>
          <dd class="leading-7 text-muted">
            后端用 Go 提供健康检查，从 OpenAPI 接口定义生成前端使用的 TypeScript 类型。
          </dd>
        </div>
      </dl>
    </section>
  </UContainer>
</template>
