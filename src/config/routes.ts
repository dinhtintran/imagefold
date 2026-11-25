import type { Locale } from './locales';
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
  pngToJpg: '/png-to-jpg/',
  webpToPng: '/webp-to-png/',
  webpToJpg: '/webp-to-jpg/',
  jpgToWebp: '/jpg-to-webp/',
} as const;
export function localePath(path: string, locale: Locale): string {
  const unprefixed = path.replace(/^\/fr(?=\/|$)/, '') || '/';
  return locale === 'fr' ? `/fr${unprefixed}` : unprefixed;
}
export function isPublicRoute(path: string): boolean {
  return Object.values(routes).some((route) => route === localePath(path, 'en'));
}
