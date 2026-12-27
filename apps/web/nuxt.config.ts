export default defineNuxtConfig({
  compatibilityDate: '2026-11-17',
  devtools: { enabled: true },
  modules: ['@nuxt/eslint', '@nuxt/ui', '@nuxt/content'],
  content: {
    experimental: { sqliteConnector: 'native' },
    build: {
      markdown: {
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
