import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
schema: ({ image }) =>
z.object({
title: z.string(),
description: z.string(),
pubDate: z.coerce.date(),
updatedDate: z.coerce.date().optional(),
heroImage: z.optional(image()),
category: z
.string()
.trim()
.optional()
.transform((val) => (val && val.length > 0 ? val : undefined)),
tags: z
.array(z.string().trim())
.default([])
.transform((arr) => [...new Set(arr.filter((t) => t.length > 0))]),
}),
});

export const collections = { blog };