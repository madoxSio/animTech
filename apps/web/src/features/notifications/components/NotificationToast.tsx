'use client';

import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { Toast } from '@/components/layout/Toast';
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
    <Toast label="Nouvelle notification" icon={<Bell className="size-4" />} className="bottom-20 md:bottom-6">
      <Link href={latest.link} onClick={dismissLatest} className="line-clamp-2 hover:underline">
        {latest.text}
      </Link>
    </Toast>
  );
}
