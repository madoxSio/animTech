'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useNotifications } from '../context/notifications-context';

const TOAST_MS = 6000;

export function NotificationToast() {
  const { latest, dismissLatest } = useNotifications();

  useEffect(() => {
    if (!latest) return;
    const timer = setTimeout(dismissLatest, TOAST_MS);
    return () => clearTimeout(timer);
  }, [latest, dismissLatest]);

  if (!latest) return null;
  return (
    <div className="toast" role="status" aria-label="Nouvelle notification">
      <Link href={latest.link} onClick={dismissLatest}>
        {latest.text}
      </Link>
    </div>
  );
}
