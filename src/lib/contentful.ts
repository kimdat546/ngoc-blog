import { readFile } from 'node:fs/promises';
import { createClient } from 'contentful';
import { unstable_cache } from 'next/cache';
import { fetchPublished } from './published.mjs';

const client = createClient({
  space: process.env.NEXT_PUBLIC_CONTENTFUL_SPACE_ID || '',
  accessToken: process.env.NEXT_PUBLIC_CONTENTFUL_ACCESS_TOKEN || '',
});

// Only scripts/build.mjs sets the directory in the prerender child process.
// At runtime ISR keeps the last good pages if a refresh fails.
const current = unstable_cache(fetchPublished, ['published-v1'], {
  tags: ['published'],
  revalidate: 60,
});

export async function publishedEntries(kind: 'blogPost' | 'category') {
  const dir = process.env.CONTENTFUL_BUILD_DIR;
  const data = dir
    ? JSON.parse(await readFile(`${dir}/${kind}.json`, 'utf8'))
    : await current(kind);
  return client.parseEntries(data).items;
}
