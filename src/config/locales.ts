export const locales = {
  en: { name: 'English', languageTag: 'en', numberLocale: 'en-US' },
  fr: { name: 'Français', languageTag: 'fr', numberLocale: 'fr-FR' },
} as const;
export type Locale = keyof typeof locales;
export function pageLocale(pathname: string): Locale {
  return pathname === '/fr' || pathname.startsWith('/fr/') ? 'fr' : 'en';
}
