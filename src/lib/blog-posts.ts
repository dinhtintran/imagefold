import { getCollection, type CollectionEntry } from 'astro:content';
import { localeCodes, prefixedLocales, type Locale } from '../config/locales';
import { localePath } from '../config/routes';

export type Post = CollectionEntry<'blog'>;

// English articles sit at the top of src/content/blog; each translation is in a folder named
// after its locale, with the same file name, so `fr/heic-to-jpg` is served at /fr/blog/heic-to-jpg/.
export function postLocale(post: Post): Locale {
  const folder = post.id.split('/').length > 1 ? post.id.split('/')[0] : 'en';
  return localeCodes.find((code) => code === folder) ?? 'en';
}

export function postSlug(post: Post): string {
  return post.id.split('/').at(-1)!;
}

export function postPath(post: Post): string {
  return localePath(`/blog/${postSlug(post)}/`, postLocale(post));
}

/**
 * Published articles in one language, newest first. Every language must have the same
 * articles: each page links to its translations, so a missing one would be a dead link.
 */
export async function getPosts(locale: Locale): Promise<Post[]> {
  const all = await getCollection('blog', ({ data }) => !data.draft);
  const slugs = (code: Locale) =>
    all
      .filter((post) => postLocale(post) === code)
      .map(postSlug)
      .sort();
  const english = slugs('en');
  for (const code of prefixedLocales) {
    const missing = english.filter((slug) => !slugs(code).includes(slug));
    const extra = slugs(code).filter((slug) => !english.includes(slug));
    if (missing.length || extra.length)
      throw new Error(
        `Blog articles must exist in every language. ${code} is missing [${missing}] and has extra [${extra}].`,
      );
  }
  // Translations are dated when they were published, so order every language by the English date.
  const englishDate = (slug: string) =>
    all.find((post) => postLocale(post) === 'en' && postSlug(post) === slug)!.data.publishedAt;
  return all
    .filter((post) => postLocale(post) === locale)
    .sort((a, b) => englishDate(postSlug(b)).getTime() - englishDate(postSlug(a)).getTime());
}

export async function blogStaticPaths(locale: Locale) {
  return (await getPosts(locale)).map((post) => ({
    params: { slug: postSlug(post) },
    props: { post },
  }));
}
