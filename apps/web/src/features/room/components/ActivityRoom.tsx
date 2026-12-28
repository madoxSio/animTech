'use client';

import type { ChildOption, RoomMember } from '@animtech/shared';
import Link from 'next/link';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { useUser } from '@/features/auth/context/user-context';
import { EnrollmentPanel } from '@/features/enrollment/components/EnrollmentPanel';
import { useEnrollment } from '@/features/enrollment/hooks/use-enrollment';
import { BannedList } from '@/features/moderation/components/BannedList';
import { KickButton } from '@/features/moderation/components/KickButton';
import { useModeration } from '@/features/moderation/hooks/use-moderation';
import { SocketError, errorMessage } from '@/lib/realtime/errors';
import { useConnectionStatus } from '@/lib/realtime/use-connection-status';
import { useRoom } from '../hooks/use-room';
import { useTyping } from '../hooks/use-typing';
import { MemberList } from './MemberList';
import { MessageForm } from './MessageForm';
import { MessageList } from './MessageList';
import { RecoveryNotice } from './RecoveryNotice';
import { TypingIndicator } from './TypingIndicator';

export function ActivityRoom({ roomId, childOptions }: { roomId: string; childOptions: ChildOption[] }) {
  const user = useUser();
  const enrollment = useEnrollment(roomId);
  const moderation = useModeration(roomId);
  const { sync: syncRoster } = enrollment;
  const { sync: syncBanned } = moderation;
  const { messages, members, error, kicked, recovered, send, sendImage } = useRoom(roomId, (snapshot) => {
    syncRoster(snapshot.roster);
    syncBanned(snapshot.banned);
  });
  const typing = useTyping(roomId, user.id);
  const online = useConnectionStatus() === 'online';
  const [moderationError, setModerationError] = useState<string | null>(null);

  if (kicked || error === 'ROOM_BANNED') {
    return (
      <div className="stack">
        <Alert>
          {kicked
            ? `${kicked.by.displayName} t'a exclu(e) de ce salon${kicked.reason ? ` : ${kicked.reason}` : '.'}`
            : errorMessage('ROOM_BANNED')}
        </Alert>
        <Link href="/activities" className="link">
          Revenir aux activités
        </Link>
      </div>
    );
  }

  const isDirection = user.role === 'direction';
  const moderate = (action: () => Promise<void>) =>
    action()
      .then(() => setModerationError(null))
      .catch((err: unknown) =>
        setModerationError(errorMessage(err instanceof SocketError ? err.code : 'TIMEOUT')),
      );

  const kickAction = (member: RoomMember) =>
    isDirection && member.id !== user.id ? (
      <KickButton member={member} onKick={(reason) => moderate(() => moderation.kick(member.id, reason))} />
    ) : null;

  return (
    <div className="stack">
      {error && <Alert>{errorMessage(error)}</Alert>}
      <RecoveryNotice recovery={recovered} />
      <MemberList members={members} action={kickAction} />
      {moderationError && <Alert>{moderationError}</Alert>}
      {isDirection && (
        <BannedList banned={moderation.banned} onUnban={(id) => void moderate(() => moderation.unban(id))} />
      )}
      <EnrollmentPanel enrollment={enrollment} childOptions={childOptions} />
      <MessageList messages={messages} currentUserId={user.id} />
      <TypingIndicator typists={typing.typists.filter((t) => members.some((m) => m.id === t.id))} />
      <MessageForm
        onSend={send}
        onSendImage={sendImage}
        onTyping={typing.startTyping}
        onStopTyping={typing.stopTyping}
        disabled={!online}
      />
    </div>
  );
}
