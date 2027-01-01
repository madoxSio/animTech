'use client';

import type {
  AddFollowUpRequest,
  InfirmaryInfo,
  InfirmarySnapshot,
  RecordCareRequest,
} from '@animtech/shared';
import { useState } from 'react';
import { http } from '@/lib/api/client';
import { useServerEvent } from '@/lib/realtime/event-stream';

export function useInfirmary(initial: InfirmarySnapshot) {
  const [snapshot, setSnapshot] = useState(initial);

  const refresh = async () => setSnapshot(await http<InfirmarySnapshot>('/infirmary'));
  const refreshQuietly = () => void refresh().catch(() => undefined);

  useServerEvent('infirmary:changed', refreshQuietly);
  useServerEvent('notifications:snapshot', refreshQuietly);

  const send = async (path: string, method: 'POST' | 'PUT', body: unknown) => {
    await http(`/infirmary${path}`, { method, body: JSON.stringify(body) });
    refreshQuietly();
  };

  return {
    ...snapshot,
    record: (input: RecordCareRequest) => send('/records', 'POST', input),
    followUp: (recordId: string, input: AddFollowUpRequest) =>
      send(`/records/${recordId}/follow-ups`, 'POST', input),
    saveInfo: (info: InfirmaryInfo) => send('/info', 'PUT', info),
  };
}
