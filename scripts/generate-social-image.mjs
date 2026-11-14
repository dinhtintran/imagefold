import { readFile } from 'node:fs/promises';
import { URL } from 'node:url';
import { chromium } from '@playwright/test';

import { site } from '../src/config/site.ts';
import { tools } from '../src/config/tools.ts';

const root = new URL('../', import.meta.url);
const font = await readFile(
  new URL('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2', root),
);
const logo = await readFile(new URL('src/assets/branding/logo-mark.png', root));
const styles = await readFile(new URL('src/styles/global.css', root), 'utf8');
const tokens = styles.match(/@theme\s*\{([\s\S]*?)\}/)[1];
const icons = await Promise.all(
  tools.map((tool) => readFile(new URL(`src/assets/tool-icons/${tool.id}.svg`, root), 'utf8')),
);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: site.socialImage.width, height: site.socialImage.height },
    deviceScaleFactor: 1,
  });
  await page.setContent(`<!doctype html><html lang="en"><head><style>
    @font-face { font-family: Geist; src: url(data:font/woff2;base64,${font.toString('base64')}); font-weight: 100 900; }
    :root { ${tokens} }
    * { box-sizing: border-box; }
    body { margin: 0; width: 1200px; height: 630px; padding: 64px 80px 44px; background: var(--color-canvas); color: var(--color-ink); font-family: Geist, sans-serif; }
    .brand { display: flex; align-items: center; gap: 18px; font-size: 38px; font-weight: 600; letter-spacing: -1.2px; }
    .brand img { width: 58px; height: 58px; }
    h1 { margin: 44px 0 20px; font-size: 78px; line-height: 1.06; font-weight: 600; letter-spacing: -3px; }
    .description { margin: 0; font-size: 25px; color: var(--color-muted); }
    .bottom { margin-top: 48px; padding-top: 26px; border-top: 1px solid var(--color-line); display: flex; justify-content: space-between; align-items: center; }
    .tools { display: flex; gap: 18px; }
    .tool { display: flex; align-items: center; gap: 7px; font-size: 16px; }
    .tool svg { width: 30px; height: 30px; }
    .domain { font-size: 18px; color: var(--color-muted); }
  </style></head><body>
    <div class="brand"><img src="data:image/png;base64,${logo.toString('base64')}" alt="">${site.name}</div>
    <h1>Every image,<br>made simple.</h1>
    <p class="description">Free image tools. No uploads. No sign-up.</p>
    <div class="bottom"><div class="tools">${tools.map((tool, i) => `<div class="tool">${icons[i]}<span>${tool.shortName}</span></div>`).join('')}</div><span class="domain">${new URL(site.url).hostname}</span></div>
  </body></html>`);
  await page.evaluate(() => globalThis.document.fonts.ready);
  await page.locator('img').evaluate((img) => img.decode());
  await page.screenshot({ path: new URL(`public${site.socialImage.path}`, root).pathname });
} finally {
  await browser.close();
}
