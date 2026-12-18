import { getTranslator } from '../i18n/server';
import type { MessageKey } from '../i18n/translate';
import type { ImageFormat } from '../lib/image/image';
import type { Locale } from './locales';
import { localePath, routes } from './routes';
import type { Tool } from './tools';

export type ConversionId = 'pngToJpg' | 'jpgToPng' | 'webpToPng' | 'webpToJpg' | 'jpgToWebp';

/** A fixed-format page that reuses the Converter engine; it is not a separate Home tool. */
export interface Conversion extends Tool {
  conversionId: ConversionId;
  source: ImageFormat;
  target: ImageFormat;
}

const definitions: readonly { id: ConversionId; source: ImageFormat; target: ImageFormat }[] = [
  { id: 'pngToJpg', source: 'image/png', target: 'image/jpeg' },
  { id: 'jpgToPng', source: 'image/jpeg', target: 'image/png' },
  { id: 'webpToPng', source: 'image/webp', target: 'image/png' },
  { id: 'webpToJpg', source: 'image/webp', target: 'image/jpeg' },
  { id: 'jpgToWebp', source: 'image/jpeg', target: 'image/webp' },
];

export function getConversions(locale: Locale = 'en'): readonly Conversion[] {
  const t = getTranslator(locale);
  return definitions.map(({ id, source, target }) => {
    // Every conversion page has the same message keys under its own prefix.
    const key = (suffix: string) => `${id}${suffix}` as MessageKey;
    const text = (suffix: string) => t(key(suffix) as Parameters<typeof t>[0]);
    return {
      id: 'convert',
      category: 'convert',
      conversionId: id,
      source,
      target,
      name: text('Name'),
      heading: text('Heading'),
      seoTitle: text('SeoTitle'),
      shortName: text('Name'),
      path: localePath(routes[id], locale),
      summary: text('Summary'),
      description: text('Description'),
      steps: [
        { title: text('Step1Title'), text: text('Step1Text') },
        { title: text('Step2Title'), text: text('Step2Text') },
        { title: t('download'), text: t('previewTheResultAndSaveTheConvertedFile') },
      ],
      plannedFeatures: [],
      faq: [1, 2, 3, 4, 5].map((n) => ({ question: text(`Q${n}`), answer: text(`A${n}`) })),
      isAvailable: true,
    };
  });
}

export function getConversion(id: ConversionId, locale: Locale = 'en'): Conversion {
  const conversion = getConversions(locale).find((item) => item.conversionId === id);
  if (!conversion) throw new Error(`Unknown conversion: ${id}`);
  return conversion;
}
