// @ts-check
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

import { site } from './src/config/site.ts';
import { tools } from './src/config/tools.ts';

const unavailableToolUrls = tools
  .filter((tool) => !tool.isAvailable)
  .map((tool) => site.url + tool.path);

// https://astro.build/config
export default defineConfig({
  site: site.url,
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    react(),
    sitemap({
      // Placeholder tool pages are noindex, so keep them out of the sitemap too.
      filter: (page) =>
        !page.includes('/404/') &&
        !unavailableToolUrls.some(
          (url) => page === url || page === url.replace(site.url, site.url + '/fr'),
        ),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
