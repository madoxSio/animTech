'use client';

import type { EnrollmentCandidate } from '@animtech/shared';
import { useEffect, useState } from 'react';
import { http } from '@/lib/api/client';

export function useCandidates(activityId: string, rosterVersion: number | undefined) {
  const [candidates, setCandidates] = useState<EnrollmentCandidate[] | null>(null);

  useEffect(() => {
    if (rosterVersion === undefined) return;
    const controller = new AbortController();
    http<EnrollmentCandidate[]>(`/activities/${activityId}/candidates`, { signal: controller.signal })
      .then(setCandidates)
      .catch(() => {});
    return () => controller.abort();
  }, [activityId, rosterVersion]);

  return candidates;
}
