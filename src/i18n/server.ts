import en from './en.json' with { type: 'json' };
import fr from './fr.json' with { type: 'json' };
import es from './es.json' with { type: 'json' };
import ptBr from './pt-br.json' with { type: 'json' };
import type { Locale } from '../config/locales';
import { translator, type MessageKey, type Messages } from './translate';
export { pageLocale } from '../config/locales';
const dictionaries = { en, fr, es, 'pt-br': ptBr } satisfies Record<
  Locale,
  Record<MessageKey, string>
>;
export function getTranslator(locale: Locale) {
  return translator(dictionaries[locale]);
}
export function getToolMessages(locale: Locale, keys: readonly MessageKey[]): Messages {
  return Object.fromEntries(keys.map((key) => [key, dictionaries[locale][key]]));
}
