import type { ReactNode } from 'react';

export function Badge({ tone, children }: { tone: 'ok' | 'muted' | 'danger'; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
