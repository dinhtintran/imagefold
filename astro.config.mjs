// @ts-check
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { URL } from 'node:url';

import { site } from './src/config/site.ts';
import { tools } from './src/config/tools.ts';
import { prefixedLocales } from './src/config/locales.ts';

const localePrefix = new RegExp(`^/(${prefixedLocales.join('|')})(?=/)`);

const unavailableToolUrls = tools
  .filter((tool) => !tool.isAvailable)
  .map((tool) => site.url + tool.path);

/** Shallow clones or a missing git binary leave `lastmod` out rather than guessing. */
function hasFullHistory() {
  try {
    return (
      execFileSync('git', ['rev-parse', '--is-shallow-repository']).toString().trim() === 'false'
    );
  } catch {
    return false;
  }
}

const fullHistory = hasFullHistory();

/** @param {string} file */
function lastCommitDate(file) {
  if (!fullHistory) return undefined;
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cI', '--', file]).toString().trim();
    return date || undefined;
  } catch {
    return undefined;
  }
}

/** @param {(string | undefined)[]} dates */
function latest(dates) {
  return dates
    .filter((date) => date !== undefined)
    .map((date) => new Date(date).toISOString())
    .sort()
    .at(-1);
}

/** @type {Map<string, Map<string, string>>} */
const messageDatesByLocale = new Map();

/**
 * When each message key last changed in one locale's messages file, so a page's `lastmod`
 * moves when its title, description, FAQ or other text changes, not only its view file.
 * @param {string} locale
 */
function messageDates(locale) {
  const cached = messageDatesByLocale.get(locale);
  if (cached) return cached;
  /** @type {Map<string, string>} */
  const dates = new Map();
  if (fullHistory) {
    try {
      const log = execFileSync(
        'git',
        ['log', '--format=date:%cI', '-p', '--unified=0', '--', `src/i18n/${locale}.json`],
        { maxBuffer: 512 * 1024 * 1024 },
      ).toString();
      // A key counts as changed when a commit adds it or changes its text. Appending a key
      // also rewrites the line above it to add a comma, which is not a change.
      for (const commit of log.split(/^date:/m).slice(1)) {
        const date = commit.slice(0, commit.indexOf('\n'));
        /** @type {Map<string, string>} */
        const removed = new Map();
        /** @type {[string, string][]} */
        const added = [];
        for (const line of commit.split('\n')) {
          const match = line.match(/^([+-])\s+"([^"]+)":\s*(.*?),?$/);
          if (match?.[1] === '-') removed.set(match[2], match[3]);
          if (match?.[1] === '+') added.push([match[2], match[3]]);
        }
        for (const [key, text] of added) {
          if (removed.get(key) !== text) dates.set(key, latest([dates.get(key), date]) ?? date);
        }
      }
    } catch {
      // Without history the view file's date is still used.
    }
  }
  messageDatesByLocale.set(locale, dates);
  return dates;
}

const toolsSource = readFileSync('src/config/tools.ts', 'utf8');

/**
 * The message keys a page shows: quoted keys in its view file, its tool's entry in
 * tools.ts and, for a conversion page, every key under its conversion id.
 * @param {string} view
 * @param {Map<string, string>} dates
 */
function pageMessageKeys(view, dates) {
  if (!existsSync(view)) return [];
  const source = readFileSync(view, 'utf8');
  const quoted = (/** @type {string} */ text) =>
    [...text.matchAll(/'([A-Za-z0-9]+)'/g)].map((match) => match[1]);
  const keys = quoted(source);
  const conversionId = source.match(/getConversion\('(\w+)'/)?.[1];
  const toolId = source.match(/getTool\('(\w+)'/)?.[1];
  if (conversionId) {
    keys.push(...[...dates.keys()].filter((key) => key.startsWith(conversionId)));
  } else if (toolId) {
    const start = toolsSource.indexOf(`id: '${toolId}',`);
    const end = toolsSource.indexOf("id: '", start + 1);
    if (start >= 0) keys.push(...quoted(toolsSource.slice(start, end < 0 ? undefined : end)));
  }
  return keys.filter((key) => dates.has(key));
}

/**
 * A page's `lastmod` is the latest commit to its view file or to any message it shows.
 * The build date would mark every page as changed on every deploy.
 * @param {string} url
 */
function pageLastmod(url) {
  const locale = new URL(url).pathname.match(localePrefix)?.[1] ?? 'en';
  const view = viewFile(url);
  const dates = messageDates(locale);
  return latest([
    lastCommitDate(view),
    ...pageMessageKeys(view, dates).map((key) => dates.get(key)),
  ]);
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
          : pageLastmod(item.url);
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
