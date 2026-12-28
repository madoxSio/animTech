'use client';

import type { ActivityRoster, EnrollmentChange } from '@animtech/shared';
import { useCallback, useEffect, useState } from 'react';
import { ACK_TIMEOUT_MS, settle } from '@/lib/realtime/emit';
import { getSocket } from '@/lib/realtime/socket';

const newest = (current: ActivityRoster | null, next: ActivityRoster) =>
  current && current.version > next.version ? current : next;

export function useEnrollment(activityId: string) {
  const [roster, setRoster] = useState<ActivityRoster | null>(null);
  const [lastChange, setLastChange] = useState<EnrollmentChange['change'] | null>(null);

  const sync = useCallback((next: ActivityRoster) => setRoster((current) => newest(current, next)), []);

  useEffect(() => {
    const socket = getSocket();
    const onChanged = ({ roster: next, change }: EnrollmentChange) => {
      if (next.activityId !== activityId) return;
      sync(next);
      setLastChange(change);
    };
    socket.on('enrollment:changed', onChanged);
    return () => {
      socket.off('enrollment:changed', onChanged);
    };
  }, [activityId, sync]);

  const apply = useCallback(
    async (event: 'enrollment:add' | 'enrollment:remove', childId: string) => {
      const { roster: next, change } = await new Promise<EnrollmentChange>((resolve, reject) =>
        getSocket().timeout(ACK_TIMEOUT_MS).emit(event, { activityId, childId }, settle(resolve, reject)),
      );
      sync(next);
      setLastChange(change);
    },
    [activityId, sync],
  );

  const enroll = useCallback((childId: string) => apply('enrollment:add', childId), [apply]);
  const unenroll = useCallback((childId: string) => apply('enrollment:remove', childId), [apply]);

  return { roster, lastChange, sync, enroll, unenroll };
}
