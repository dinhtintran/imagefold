import type { ReactNode } from 'react';

export default function FileDetails({ children }: { children: ReactNode }) {
  return (
    <details className="mt-3 text-xs text-muted">
      <summary className="min-h-8 cursor-pointer py-2 hover:text-ink">File details</summary>
      <p className="pb-1 leading-6">{children}</p>
    </details>
  );
}
