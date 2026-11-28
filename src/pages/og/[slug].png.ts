import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

export async function getStaticPaths() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.map((post) => ({
    params: { slug: post.id },
    props: { post },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const { post } = props;

  const fontRes = await fetch(
    'https://cdn.jsdelivr.net/fontsource/fonts/jetbrains-mono@latest/latin-700-normal.ttf'
  );
  const fontData = await fontRes.arrayBuffer();

  const svg = await satori(
    {
      type: 'div',
      props: {
        style: {
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#09090b',
          border: '2px solid #27272a',
          padding: '64px',
          fontFamily: 'JetBrains Mono',
          color: '#f4f4f5',
        },
        children: [
          {
            type: 'div',
            props: {
              style: { display: 'flex', alignItems: 'center', gap: '12px', color: '#4ade80', fontSize: 24 },
              children: '~/void-notes $ cat post.md',
            },
          },
          {
            type: 'div',
            props: {
              style: { display: 'flex', flexDirection: 'column', gap: '20px' },
              children: [
                {
                  type: 'div',
                  props: {
                    style: { fontSize: 56, fontWeight: 700, lineHeight: 1.15, color: '#ffffff' },
                    children: post.data.title,
                  },
                },
                {
                  type: 'div',
                  props: {
                    style: { fontSize: 26, color: '#a1a1aa', lineHeight: 1.4 },
                    children: post.data.description || '',
                  },
                },
              ],
            },
          },
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                borderTop: '1px solid #27272a',
                paddingTop: '24px',
                fontSize: 22,
                color: '#71717a',
              },
              children: [
                { type: 'span', props: { children: 'void-notes-7776.vercel.app' } },
                {
                  type: 'span',
                  props: {
                    children: new Date(post.data.pubDate).toISOString().split('T')[0],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      width: 1200,
      height: 630,
      fonts: [{ name: 'JetBrains Mono', data: fontData, weight: 700, style: 'normal' }],
    }
  );

  const resvg = new Resvg(svg);
  const pngBuffer = resvg.render().asPng();

  return new Response(pngBuffer, {
    headers: { 'Content-Type': 'image/png' },
  });
};
