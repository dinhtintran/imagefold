import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const toolIds = [
  'compress',
  'resize',
  'crop',
  'convert',
  'rotate',
  'watermark',
  'meme',
  'heic',
  'metadata',
  'merge',
  'blur',
] as const;

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** Shorter title for the browser tab and search results; defaults to `title`. */
      seoTitle: z.string().optional(),
      /** One or two sentences, up to about 160 characters: the meta description. */
      description: z.string().max(170),
      publishedAt: z.coerce.date(),
      updatedAt: z.coerce.date().optional(),
      /** 1200×630 image: the article header and the social sharing image. */
      cover: image(),
      coverAlt: z.string(),
      relatedTools: z.array(z.enum(toolIds)).default([]),
      faq: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
      sources: z.array(z.object({ title: z.string(), url: z.url() })).default([]),
      draft: z.boolean().default(false),
    }),
});

export const collections = { blog };
