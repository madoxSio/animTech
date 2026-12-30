'use client';

import { useEffect, useState } from 'react';
import type { Recovery } from '../hooks/use-room';

const VISIBLE_MS = 6000;

const label = (count: number) =>
  count === 0
    ? 'Reconnecté : rien de manqué.'
    : `Reconnecté : ${count} message${count > 1 ? 's' : ''} rattrapé${count > 1 ? 's' : ''}.`;

export function RecoveryNotice({ recovery }: { recovery: Recovery | null }) {
  const [hiddenAt, setHiddenAt] = useState<number | null>(null);

  useEffect(() => {
    if (!recovery) return;
    const timer = setTimeout(() => setHiddenAt(recovery.at), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [recovery]);

  if (!recovery || hiddenAt === recovery.at) return null;
  return (
    <div className="mx-4 mt-3 rounded-lg bg-success/15 px-3 py-2 text-sm" role="status">
      {label(recovery.count)}
    </div>
  );
}
