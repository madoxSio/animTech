'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { HttpError } from '@/lib/api/client';
import { planError } from '../lib/labels';

export function usePlanAction() {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setSending(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (err) {
      setError(planError(err instanceof HttpError ? err.body?.error : undefined));
      return false;
    } finally {
      setSending(false);
      startRefresh(() => router.refresh());
    }
  }

  return { run, error, clearError: () => setError(null), pending: sending || refreshing };
}
