import { useToolLocale } from '../../i18n/ToolLocale';
import type { ReactNode } from 'react';

export default function FileDetails({ children }: { children: ReactNode }) {
  const { t } = useToolLocale();
  return (
    <details className="mt-3 text-xs text-muted">
      <summary className="disclosure flex min-h-10 cursor-pointer items-center gap-2 py-2 hover:text-ink">
        {' '}
        {t('fileDetails')}{' '}
      </summary>
      <p className="pb-1 leading-6">{children}</p>
    </details>
  );
}
