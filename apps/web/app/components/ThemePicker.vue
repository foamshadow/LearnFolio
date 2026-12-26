<script setup lang="ts">
const colorMode = useColorMode()
const modes = [
  { value: 'system', label: '跟随系统', icon: 'M3 4h18v13H3zM12 17v3m-4 0h8' },
  {
    value: 'light',
    label: '浅色',
    icon: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  },
  { value: 'dark', label: '深色', icon: 'M21 14A9 9 0 0 1 10 3a9.1 9.1 0 1 0 11 11Z' },
] as const
</script>

<template>
  <fieldset class="flex shrink-0 rounded-full border border-default bg-muted p-1">
    <legend class="sr-only">外观主题</legend>
    <label v-for="mode in modes" :key="mode.value" :title="mode.label" class="cursor-pointer">
      <!-- 服务端无法读取浏览器偏好，等主题确定后再标记选中项。 -->
      <input
        type="radio"
        name="theme"
        class="peer sr-only"
        :aria-label="mode.label"
        :value="mode.value"
        :checked="!colorMode.unknown && colorMode.preference === mode.value"
        @change="colorMode.preference = mode.value"
      />
      <span
        class="grid size-8 place-items-center rounded-full text-muted hover:text-highlighted peer-checked:bg-default peer-checked:text-emerald-700 peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 dark:peer-checked:text-emerald-400"
      >
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path :d="mode.icon" />
        </svg>
      </span>
    </label>
  </fieldset>
</template>
