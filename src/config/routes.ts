import { prefixedLocales, type Locale } from './locales';
export const routes = {
  home: '/',
  tools: '/tools/',
  about: '/about/',
  privacy: '/privacy/',
  contact: '/contact/',
  compress: '/compress-image/',
  resize: '/resize-image/',
  crop: '/crop-image/',
  convert: '/convert-image/',
  rotate: '/rotate-image/',
  watermark: '/watermark-image/',
  meme: '/meme-generator/',
  heic: '/heic-to-jpg/',
  svg: '/svg-to-png/',
  gif: '/gif-to-jpg/',
  screenshot: '/screenshot-beautifier/',
  metadata: '/remove-metadata/',
  mockup: '/notes-app-mockup/',
  merge: '/merge-images/',
  blur: '/blur-image/',
  pngToJpg: '/png-to-jpg/',
  jpgToPng: '/jpg-to-png/',
  webpToPng: '/webp-to-png/',
  webpToJpg: '/webp-to-jpg/',
  jpgToWebp: '/jpg-to-webp/',
} as const;
const localePrefix = new RegExp(`^/(${prefixedLocales.join('|')})(?=/|$)`);
export function localePath(path: string, locale: Locale): string {
  const unprefixed = path.replace(localePrefix, '') || '/';
  return locale === 'en' ? unprefixed : `/${locale}${unprefixed}`;
}
// The blog index and its articles exist in every language too (enforced in lib/blog-posts.ts).
const blogPath = /^\/blog\/([a-z0-9-]+\/)?$/;
export function isPublicRoute(path: string): boolean {
  const englishPath = localePath(path, 'en');
  return Object.values(routes).some((route) => route === englishPath) || blogPath.test(englishPath);
}
