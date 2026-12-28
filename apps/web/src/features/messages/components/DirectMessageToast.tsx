'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useDirectMessages } from '../context/direct-messages-context';

const TOAST_MS = 6000;

export function DirectMessageToast() {
  const { latest, dismissLatest } = useDirectMessages();

  useEffect(() => {
    if (!latest) return;
    const timer = setTimeout(dismissLatest, TOAST_MS);
    return () => clearTimeout(timer);
  }, [latest, dismissLatest]);

  if (!latest) return null;
  return (
    <div className="toast toast-dm" role="status" aria-label="Nouveau message privé">
      <Link href={`/messages/${latest.from.id}`} onClick={dismissLatest}>
        ✉️ {latest.from.displayName} : {latest.content}
      </Link>
    </div>
  );
}
