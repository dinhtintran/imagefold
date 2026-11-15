import { ImageProcessingError } from '../lib/image/image';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Locale } from '../config/locales';
import { translator, formatMessage, type Messages } from './translate';
export interface ToolLocaleProps {
  locale: Locale;
  messages: Messages;
}
const Context = createContext<
  | (ToolLocaleProps & { t: ReturnType<typeof translator>; errorText: (cause: unknown) => string })
  | null
>(null);
export function ToolLocaleProvider({
  locale,
  messages,
  children,
}: ToolLocaleProps & { children: ReactNode }) {
  const value = useMemo(() => {
    const t = translator(messages);
    return {
      locale,
      messages,
      t,
      errorText: (cause: unknown) =>
        cause instanceof ImageProcessingError
          ? formatMessage(messages, `error_${cause.code}`, cause.parameters)
          : t('couldnTFinish'),
    };
  }, [locale, messages]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useToolLocale() {
  const value = useContext(Context);
  if (!value) throw new Error('ToolLocaleProvider is required');
  return value;
}
