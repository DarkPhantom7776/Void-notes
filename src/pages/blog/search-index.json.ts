import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { buildSearchIndex } from '../../utils/blog';

export const GET: APIRoute = async () => {
const posts = await getCollection('blog');
const index = buildSearchIndex(posts);

return new Response(JSON.stringify(index), {
headers: {
'Content-Type': 'application/json; charset=utf-8',
},
});
};
