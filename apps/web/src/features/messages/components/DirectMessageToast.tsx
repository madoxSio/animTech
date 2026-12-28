'use client';

import { MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { Toast } from '@/components/layout/Toast';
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
    <Toast
      label="Nouveau message privé"
      icon={<MessageCircle className="size-4" />}
      className="bottom-36 md:bottom-24"
    >
      <Link
        href={`/messages/${latest.from.id}`}
        onClick={dismissLatest}
        className="line-clamp-2 hover:underline"
      >
        <span className="font-medium">{latest.from.displayName}</span> : {latest.content}
      </Link>
    </Toast>
  );
}
