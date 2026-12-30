import type { Locale } from '../config/locales';
import { locales } from '../config/locales';

const WORDS_PER_MINUTE = 220;

/** Counts the words a reader sees: MDX imports, tags and code fences are dropped. */
export function readingMinutes(source: string, extraWords = 0): number {
  const text = source
    .replace(/^import .*$/gm, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[{}[\]()#*_`|>-]/g, ' ');
  const words = text.split(/\s+/).filter((word) => /\p{L}|\p{N}/u.test(word)).length + extraWords;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

export function formatPostDate(date: Date, locale: Locale = 'en'): string {
  return new Intl.DateTimeFormat(locales[locale].numberLocale, {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(date);
}

/** Fixed decimals in the page's number style, without thousands separators. */
function decimal(value: number, digits: number, locale: Locale): string {
  return new Intl.NumberFormat(locales[locale].numberLocale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: false,
  }).format(value);
}

/** File sizes in the article, in the same binary units the tools show (Kio/Mio in French). */
export function kib(bytes: number, locale: Locale = 'en'): string {
  const [kibUnit, mibUnit] = locale === 'fr' ? ['Kio', 'Mio'] : ['KiB', 'MiB'];
  return bytes >= 1024 * 1024
    ? `${decimal(bytes / 1024 / 1024, 2, locale)} ${mibUnit}`
    : `${decimal(bytes / 1024, bytes < 10 * 1024 ? 1 : 0, locale)} ${kibUnit}`;
}

/**
 * File sizes in the 1,000-byte KB that upload forms and the compressor's size limit use, with up
 * to two decimals, so a file just under a limit never rounds up to it: "99.95 KB", "99,95 ko".
 */
export function kb(bytes: number, locale: Locale = 'en'): string {
  const value = new Intl.NumberFormat(locales[locale].numberLocale, {
    maximumFractionDigits: 2,
  }).format(bytes / 1000);
  return `${value} ${locale === 'fr' ? 'ko' : 'KB'}`;
}

/** A whole percentage written the way the page's language writes it: "39%", "39 %". */
export function percent(value: number, locale: Locale = 'en'): string {
  return new Intl.NumberFormat(locales[locale].numberLocale, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(value / 100);
}

/**
 * Number helpers for a translated article, so its figures use the reader's decimal comma
 * and units: `export const f = formatters('fr')`, then `{f.kib(bytes)}` in the text.
 */
export function formatters(locale: Locale) {
  return {
    kib: (bytes: number) => kib(bytes, locale),
    kb: (bytes: number) => kb(bytes, locale),
    percent: (value: number) => percent(value, locale),
    /** A measured score such as a PSNR in dB, with up to one decimal. */
    score: (value: number) =>
      new Intl.NumberFormat(locales[locale].numberLocale, { maximumFractionDigits: 1 }).format(
        value,
      ),
    times: (bytes: number, reference: number, digits = 0) =>
      decimal(bytes / reference, digits, locale),
  };
}

/** "39% smaller" style comparison between two byte counts. */
export function percentSmaller(bytes: number, reference: number): number {
  return Math.round((1 - bytes / reference) * 100);
}

interface PostLike {
  body?: string;
  data: { faq: { question: string; answer: string }[] };
}

/** Reading time for a post, counting the FAQ the layout adds after the body. */
export function postMinutes(post: PostLike): number {
  const faqWords = post.data.faq.reduce(
    (total, item) => total + `${item.question} ${item.answer}`.split(/\s+/).length,
    0,
  );
  return readingMinutes(post.body ?? '', faqWords);
}

/** "47% larger" style comparison between two byte counts. */
export function percentLarger(bytes: number, reference: number): number {
  return Math.round((bytes / reference - 1) * 100);
}

/** How many times larger `bytes` is than `reference`, for example "7.5". */
export function timesLarger(bytes: number, reference: number, digits = 0): string {
  return (bytes / reference).toFixed(digits);
}
