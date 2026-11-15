import { copyFile } from 'node:fs/promises';
// Workers Static Assets uses the nearest 404.html for an unmatched path.
await copyFile('dist/fr/404/index.html', 'dist/fr/404.html');
