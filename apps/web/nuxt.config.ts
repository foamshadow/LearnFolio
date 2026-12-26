export default defineNuxtConfig({
  compatibilityDate: '2026-11-17',
  devtools: { enabled: true },
  modules: ['@nuxt/eslint', '@nuxt/ui', '@nuxt/content'],
  content: { experimental: { sqliteConnector: 'native' } },
  css: ['~/assets/css/main.css'],
  app: { head: { htmlAttrs: { lang: 'zh-CN' } } },
  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:8080',
    },
  },
})
