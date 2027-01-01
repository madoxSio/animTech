'use client';

import { useRouter } from 'next/navigation';
import { useServerEvent } from '@/lib/realtime/event-stream';

export function PlanningRefresh() {
  const router = useRouter();

  useServerEvent('planning:changed', () => router.refresh());
  // Envoyé à chaque (re)connexion du flux : rattrape ce qui a changé pendant une coupure.
  useServerEvent('notifications:snapshot', () => router.refresh());

  return null;
}
