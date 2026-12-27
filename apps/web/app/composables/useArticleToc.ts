import type { TocLink } from '@nuxt/content'
import { computed, ref, watchPostEffect, type Ref } from 'vue'

function flatten(links: TocLink[]): TocLink[] {
  return links.flatMap((link) => [link, ...flatten(link.children ?? [])])
}

export function useArticleToc(
  body: Readonly<Ref<HTMLElement | null>>,
  links: Readonly<Ref<TocLink[]>>,
) {
  const sections = computed(() => flatten(links.value))
  const activeId = ref('')
  let requestedId = ''

  // 再次点击同一个锚点时浏览器不会触发 hashchange。
  function selectSection(id: string) {
    requestedId = id
    activeId.value = id
  }

  watchPostEffect((onCleanup) => {
    const root = body.value
    const ids = new Set(sections.value.map((link) => link.id))
    if (!root || !ids.size) return

    let headings: HTMLElement[] = []
    let frame = 0
    let wasAtBottom = false
    function syncHash() {
      requestedId = root?.querySelector(':target')?.id ?? ''
      schedule()
    }

    function update() {
      frame = 0
      const first = headings[0]
      if (!first) return

      // 用与锚点跳转相同的偏移判断当前节，避免多个可见标题同时高亮。
      const offset = parseFloat(getComputedStyle(first).scrollMarginTop)
      const bottom = document.documentElement.scrollHeight - window.innerHeight
      let current = first
      const atBottom = window.scrollY >= bottom - 1
      if (atBottom) {
        // 短尾章无法滚到视口上沿。点击时尊重目标，手动滚到底则选最后一节。
        const target = headings.find(
          (h) => h.id === requestedId && h.getBoundingClientRect().top >= offset - 1,
        )
        current = target ?? (bottom > 1 ? headings.at(-1)! : first)
      } else {
        if (wasAtBottom) requestedId = ''
        for (const heading of headings) {
          if (heading.getBoundingClientRect().top > offset + 1) break
          current = heading
        }
      }
      wasAtBottom = atBottom
      activeId.value = current.id
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }

    const observer = new ResizeObserver(() => {
      // 只读取本篇正文。页面切换时新旧文章可能短暂共用相同的章节 ID。
      headings = Array.from(root.querySelectorAll<HTMLElement>('[id]')).filter((el) =>
        ids.has(el.id),
      )
      schedule()
    })
    observer.observe(root)
    syncHash()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('hashchange', syncHash)
    onCleanup(() => {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('hashchange', syncHash)
      cancelAnimationFrame(frame)
    })
  })

  return { sections, activeId, selectSection }
}
