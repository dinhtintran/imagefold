import { copyFile } from 'node:fs/promises';
import { prefixedLocales } from '../src/config/locales.ts';
// Workers Static Assets uses the nearest 404.html for an unmatched path.
for (const code of prefixedLocales)
  await copyFile(`dist/${code}/404/index.html`, `dist/${code}/404.html`);
