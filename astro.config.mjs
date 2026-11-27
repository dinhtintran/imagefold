// @ts-check
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { URL } from 'node:url';

import { site } from './src/config/site.ts';
import { tools } from './src/config/tools.ts';
import { prefixedLocales } from './src/config/locales.ts';

const localePrefix = new RegExp(`^/(${prefixedLocales.join('|')})(?=/)`);

const unavailableToolUrls = tools
  .filter((tool) => !tool.isAvailable)
  .map((tool) => site.url + tool.path);

/**
 * Each page's content lives in one view file, so its last commit date is an honest
 * `lastmod`. The build date would mark every page as changed on every deploy.
 * Shallow clones or a missing git binary leave `lastmod` out rather than guessing.
 */
/** @param {string} file */
function lastCommitDate(file) {
  try {
    if (execFileSync('git', ['rev-parse', '--is-shallow-repository']).toString().trim() === 'true')
      return undefined;
    const date = execFileSync('git', ['log', '-1', '--format=%cI', '--', file]).toString().trim();
    return date || undefined;
  } catch {
    return undefined;
  }
}

/**
 * An article's own dates are the honest `lastmod`: `updatedAt` when set, else `publishedAt`.
 * @param {string} file
 */
function articleDate(file) {
  const source = readFileSync(file, 'utf8');
  const date =
    source.match(/^updatedAt:\s*(\S+)/m)?.[1] ?? source.match(/^publishedAt:\s*(\S+)/m)?.[1];
  return date ? new Date(date).toISOString() : undefined;
}

/**
 * English articles are in src/content/blog, translations in a folder named after the locale.
 * @param {string} pathname
 */
function blogLastmod(pathname) {
  const locale = pathname.match(localePrefix)?.[1];
  const folder = locale ? `src/content/blog/${locale}` : 'src/content/blog';
  const slug = pathname.replace(localePrefix, '').replace(/^\/blog\/|\/$/g, '');
  if (slug) return articleDate(`${folder}/${slug}.mdx`);
  // The index changes whenever any article in its language does.
  return readdirSync(folder)
    .filter((name) => name.endsWith('.mdx'))
    .map((name) => articleDate(`${folder}/${name}`))
    .filter(Boolean)
    .sort()
    .at(-1);
}

/** @param {string} url */
function viewFile(url) {
  const path = new URL(url).pathname.replace(localePrefix, '');
  const slug = path === '/' ? 'index' : path.replace(/^\/|\/$/g, '');
  return `src/views/${slug}.astro`;
}

// https://astro.build/config
export default defineConfig({
  site: site.url,
  output: 'static',
  trailingSlash: 'always',
  markdown: { shikiConfig: { theme: 'github-light' } },
  integrations: [
    react(),
    mdx(),
    sitemap({
      // Placeholder tool pages are noindex, so keep them out of the sitemap too.
      filter: (page) =>
        !page.includes('/404/') &&
        !unavailableToolUrls.some(
          (url) =>
            page === url ||
            prefixedLocales.some((code) => page === url.replace(site.url, `${site.url}/${code}`)),
        ),
      serialize(item) {
        const pathname = new URL(item.url).pathname;
        const lastmod = pathname.replace(localePrefix, '').startsWith('/blog/')
          ? blogLastmod(pathname)
          : lastCommitDate(viewFile(item.url));
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
