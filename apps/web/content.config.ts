import { defineCollection, defineContentConfig } from '@nuxt/content'
import { article, milestone, validateContent } from './content-schema'

const drafts = validateContent(new URL('./content/', import.meta.url))

export default defineContentConfig({
  collections: {
    articles: defineCollection({
      type: 'page',
      source: { include: 'articles/*.md', exclude: drafts },
      schema: article,
    }),
    timeline: defineCollection({
      type: 'data',
      source: 'timeline/*.yml',
      schema: milestone,
    }),
  },
})
