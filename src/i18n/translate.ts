import type en from './en.json';
import type { messageParameters } from './message-parameters';
export type MessageKey = keyof typeof en;
export type Messages = Partial<Record<MessageKey, string>>;
export type Parameters = Record<string, string | number>;
type NamedParameters = typeof messageParameters;
type Arguments<K extends MessageKey> = K extends keyof NamedParameters
  ? [parameters: Record<NamedParameters[K][number], string | number>]
  : [parameters?: never];
export type Translator = <K extends MessageKey>(key: K, ...args: Arguments<K>) => string;

/** Also used for typed image errors whose parameters arrive with the error code. */
export function formatMessage(
  messages: Messages,
  key: MessageKey,
  parameters: Parameters = {},
): string {
  const message = messages[key];
  if (!message) throw new Error(`Missing translation: ${key}`);
  return message.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = parameters[name];
    if (value === undefined) throw new Error(`Missing translation parameter: ${key}.${name}`);
    return String(value);
  });
}
export function translator(messages: Messages): Translator {
  return ((key: MessageKey, parameters: Parameters = {}) =>
    formatMessage(messages, key, parameters)) as Translator;
}
