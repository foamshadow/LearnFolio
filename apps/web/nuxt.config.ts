function glyph(path: string) {
  return {
    body: `<path d="${path}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>`,
  }
}

export default defineNuxtConfig({
  compatibilityDate: '2026-11-17',
  devtools: { enabled: true },
  modules: ['@nuxt/eslint', '@nuxt/ui', '@nuxt/content'],
  // 标题锚点与代码复制按钮随页面提供，避免 SSR 等待外部图标服务。
  appConfig: {
    ui: { icons: { hash: 'i-lf-hash', copy: 'i-lf-copy', copyCheck: 'i-lf-copied' } },
  },
  icon: {
    customCollections: [
      {
        prefix: 'lf',
        icons: {
          hash: glyph('M6 2 4 14M12 2l-2 12M2 6h12M2 10h12'),
          copy: glyph('M6 6h8v8H6zM10 3V2H2v8h1'),
          copied: glyph('M3 8l3 3 7-7'),
        },
      },
    ],
    clientBundle: { includeCustomCollections: true },
  },
  content: {
    experimental: { sqliteConnector: 'native' },
    build: {
      markdown: {
        toc: { depth: 5 },
        highlight: {
          theme: { default: 'github-light', light: 'github-light', dark: 'github-dark' },
          langs: ['go', 'sql', 'js', 'json', 'css', 'diff', 'md'],
        },
      },
    },
  },
  css: ['~/assets/css/main.css'],
  app: { head: { htmlAttrs: { lang: 'zh-CN' } } },
  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:8080',
    },
  },
})
