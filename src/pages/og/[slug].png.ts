import fs from 'node:fs/promises';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import satori, { type Font } from 'satori';
import { Resvg } from '@resvg/resvg-js';

const FONT_NAME = 'OGFont';
const JETBRAINS_URL =
  'https://cdn.jsdelivr.net/fontsource/fonts/jetbrains-mono@latest/latin-700-normal.ttf';

let cachedFontsPromise: Promise<Font[]> | null = null;

async function loadFonts(): Promise<Font[]> {
  // 1. Intenta cargar JetBrains Mono remoto con timeout corto (2.5s)
  try {
    const res = await fetch(JETBRAINS_URL, { signal: AbortSignal.timeout(2500) });
    if (res.ok) {
      const boldData = await res.arrayBuffer();
      return [
        { name: FONT_NAME, data: boldData, weight: 400, style: 'normal' },
        { name: FONT_NAME, data: boldData, weight: 700, style: 'normal' },
      ];
    }
  } catch {
    // Fallback silencioso a fuentes locales si hay timeout o modo offline
  }

  // 2. Fallback 100% local usando las fuentes del repo
  const fontsDir = path.join(process.cwd(), 'src', 'assets', 'fonts');
  const [regular, bold] = await Promise.all([
    fs.readFile(path.join(fontsDir, 'atkinson-regular.woff')),
    fs.readFile(path.join(fontsDir, 'atkinson-bold.woff')),
  ]);

  return [
    { name: FONT_NAME, data: regular, weight: 400, style: 'normal' },
    { name: FONT_NAME, data: bold, weight: 700, style: 'normal' },
  ];
}

function getFonts(): Promise<Font[]> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = loadFonts();
  }
  return cachedFontsPromise;
}

export async function getStaticPaths() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.map((post) => ({
    params: { slug: post.id },
    props: { post },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as { post: CollectionEntry<'blog'> };
  const fonts = await getFonts();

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
          fontFamily: FONT_NAME,
          color: '#f4f4f5',
        },
        children: [
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                color: '#4ade80',
                fontSize: 24,
                fontWeight: 700,
              },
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
                    style: { fontSize: 26, fontWeight: 400, color: '#a1a1aa', lineHeight: 1.4 },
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
                fontWeight: 400,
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
      fonts,
    }
  );

  const resvg = new Resvg(svg);
  const pngBuffer = resvg.render().asPng();

  return new Response(new Uint8Array(pngBuffer), {
    headers: { 'Content-Type': 'image/png' },
  });
};