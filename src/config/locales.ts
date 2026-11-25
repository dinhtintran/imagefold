export const locales = {
  en: { name: 'English', languageTag: 'en', numberLocale: 'en-US', ogLocale: 'en_US' },
  fr: { name: 'Français', languageTag: 'fr', numberLocale: 'fr-FR', ogLocale: 'fr_FR' },
  es: { name: 'Español', languageTag: 'es', numberLocale: 'es-ES', ogLocale: 'es_ES' },
} as const;
export type Locale = keyof typeof locales;
export const localeCodes = Object.keys(locales) as Locale[];
/** English pages are unprefixed; every other locale lives under `/<code>/`. */
export const prefixedLocales = localeCodes.filter((code) => code !== 'en');
export function pageLocale(pathname: string): Locale {
  return (
    prefixedLocales.find((code) => pathname === `/${code}` || pathname.startsWith(`/${code}/`)) ??
    'en'
  );
}
