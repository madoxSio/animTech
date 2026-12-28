'use client';

import type { ChildOption } from '@animtech/shared';
import { Alert } from '@/components/ui/Alert';
import { useUser } from '@/features/auth/context/user-context';
import { EnrollmentPanel } from '@/features/enrollment/components/EnrollmentPanel';
import { useEnrollment } from '@/features/enrollment/hooks/use-enrollment';
import { errorMessage } from '@/lib/realtime/errors';
import { useRoom } from '../hooks/use-room';
import { MemberList } from './MemberList';
import { MessageForm } from './MessageForm';
import { MessageList } from './MessageList';

export function ActivityRoom({ roomId, childOptions }: { roomId: string; childOptions: ChildOption[] }) {
  const user = useUser();
  const enrollment = useEnrollment(roomId);
  const { sync } = enrollment;
  const { messages, members, error, send } = useRoom(roomId, (snapshot) => sync(snapshot.roster));

  return (
    <div className="stack">
      {error && <Alert>{errorMessage(error)}</Alert>}
      <MemberList members={members} />
      <EnrollmentPanel enrollment={enrollment} childOptions={childOptions} />
      <MessageList messages={messages} currentUserId={user.id} />
      <MessageForm onSend={send} />
    </div>
  );
}
