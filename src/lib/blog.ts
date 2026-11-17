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

/** File sizes in the article, in the same binary units the tools show. */
export function kib(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(2)} MiB`
    : `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KiB`;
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
