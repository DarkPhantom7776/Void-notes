import type { CollectionEntry } from 'astro:content';

export type BlogPost = CollectionEntry<'blog'>;

export const UNCATEGORIZED_LABEL = 'Sin clasificar';

export interface SearchIndexItem {
id: string;
title: string;
description: string;
category: string;
tags: string[];
pubDate: string;
content: string;
}

export interface ArchiveMonthGroup {
month: number;
monthName: string;
posts: BlogPost[];
}

export interface ArchiveYearGroup {
year: number;
months: ArchiveMonthGroup[];
}

export function getPostCategory(post: BlogPost): string {
return post.data.category ?? UNCATEGORIZED_LABEL;
}

export function normalizeText(text: string): string {
return text
.normalize('NFD')
.replace(/[\u0300-\u036f]/g, '')
.toLowerCase()
.trim();
}

export function stripMarkdown(markdown: string): string {
return markdown
.replace(/^---[\s\S]*?---/, ' ')
.replace(/```[\s\S]*?```/g, ' ')
.replace(/`[^`]*`/g, ' ')
.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
.replace(/<[^>]+>/g, ' ')
.replace(/^#{1,6}\s+/gm, '')
.replace(/[*_~>-]/g, ' ')
.replace(/\s+/g, ' ')
.trim();
}

export function getUniqueCategories(posts: BlogPost[]): string[] {
const set = new Set<string>();
for (const post of posts) {
set.add(getPostCategory(post));
}

return Array.from(set).sort((a, b) => {
if (a === UNCATEGORIZED_LABEL) return 1;
if (b === UNCATEGORIZED_LABEL) return -1;
return a.localeCompare(b, 'es', { sensitivity: 'base' });
});
}

export function getUniqueTags(posts: BlogPost[]): string[] {
const set = new Set<string>();
for (const post of posts) {
for (const tag of post.data.tags) {
set.add(tag);
}
}

return Array.from(set).sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
}

export function buildSearchIndex(posts: BlogPost[]): SearchIndexItem[] {
return posts.map((post) => ({
id: post.id,
title: post.data.title,
description: post.data.description,
category: getPostCategory(post),
tags: post.data.tags,
pubDate: post.data.pubDate.toISOString(),
content: stripMarkdown(post.body ?? ''),
}));
}

export function groupPostsByYearMonth(posts: BlogPost[]): ArchiveYearGroup[] {
const sorted = [...posts].sort(
(a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
);

const yearMap = new Map<number, Map<number, BlogPost[]>>();

for (const post of sorted) {
const year = post.data.pubDate.getFullYear();
const month = post.data.pubDate.getMonth();

if (!yearMap.has(year)) {
yearMap.set(year, new Map());
}

const monthMap = yearMap.get(year)!;
if (!monthMap.has(month)) {
monthMap.set(month, []);
}

monthMap.get(month)!.push(post);
}

const formatter = new Intl.DateTimeFormat('es-ES', { month: 'long' });

return Array.from(yearMap.entries())
.sort(([yearA], [yearB]) => yearB - yearA)
.map(([year, monthMap]) => ({
year,
months: Array.from(monthMap.entries())
.sort(([monthA], [monthB]) => monthB - monthA)
.map(([month, monthPosts]) => {
const rawName = formatter.format(new Date(year, month, 1));
const monthName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
return {
month,
monthName,
posts: monthPosts,
};
}),
}));
}
