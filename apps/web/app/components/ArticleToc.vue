<script setup lang="ts">
import type { TocLink } from '@nuxt/content'

const props = defineProps<{ sections: TocLink[]; activeId: string }>()
const emit = defineEmits<{ select: [id: string] }>()
const open = ref(false)
const button = useTemplateRef('button')
const list = useTemplateRef('list')
const listId = useId()
const current = computed(() => props.sections.find((item) => item.id === props.activeId))

function select(id: string) {
  open.value = false
  emit('select', id)
}

function closeMenu() {
  if (open.value) {
    open.value = false
    button.value?.focus({ preventScroll: true })
  }
}

function leave(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) {
    open.value = false
  }
}

// 只滚动目录自身，长目录切换章节时不抢正文的滚动位置。
watch(
  [current, open],
  () => {
    const container = list.value
    const active = container?.querySelector('[aria-current]')
    if (!container || !active || !container.clientHeight) return
    const { top, bottom } = container.getBoundingClientRect()
    const rect = active.getBoundingClientRect()
    if (rect.top < top) container.scrollTop += rect.top - top
    else if (rect.bottom > bottom) container.scrollTop += rect.bottom - bottom
  },
  { flush: 'post' },
)
</script>

<template>
  <nav
    aria-label="本文目录"
    class="sticky top-0 z-10 self-start border-b border-default bg-default lg:top-8 lg:col-start-2 lg:row-start-1 lg:border-0"
    @keydown.esc="closeMenu"
    @focusout="leave"
  >
    <button
      ref="button"
      type="button"
      class="flex w-full cursor-pointer items-center gap-3 py-4 text-left text-sm lg:hidden"
      :aria-controls="listId"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span class="shrink-0 font-semibold text-highlighted">本文目录</span>
      <span class="truncate text-emerald-700 dark:text-emerald-400">{{ current?.text }}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        class="ml-auto size-4 shrink-0"
        :class="{ 'rotate-180': open }"
      >
        <path
          d="m3 6 5 5 5-5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <p class="mb-3 hidden text-sm font-semibold text-highlighted lg:block">本文目录</p>
    <ol
      :id="listId"
      ref="list"
      class="absolute inset-x-0 top-full max-h-[60dvh] overflow-y-auto overscroll-contain border-b border-default bg-default pb-3 shadow-sm lg:static lg:block lg:max-h-[calc(100dvh-7rem)] lg:border-0 lg:pb-0 lg:shadow-none"
      :class="{ hidden: !open }"
    >
      <li v-for="section in sections" :key="section.id">
        <a
          :href="`#${encodeURIComponent(section.id)}`"
          :aria-current="section.id === activeId ? 'location' : undefined"
          :style="{ paddingInlineStart: `${section.depth - 1}rem` }"
          class="block border-l-2 border-default py-2 pr-2 text-sm leading-6 text-muted hover:text-highlighted focus-visible:-outline-offset-2 aria-[current]:border-emerald-600 aria-[current]:font-semibold aria-[current]:text-emerald-700 dark:aria-[current]:border-emerald-400 dark:aria-[current]:text-emerald-400"
          @click.exact="select(section.id)"
          >{{ section.text }}</a
        >
      </li>
    </ol>
  </nav>
</template>
