'use client';

import type { ChildOption, RoomMember } from '@animtech/shared';
import Link from 'next/link';
import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
      <Card className="mx-auto max-w-md items-center gap-4 p-8 text-center">
        <p className="text-sm">
          {kicked
            ? `${kicked.by.displayName} t'a exclu(e) de ce salon${kicked.reason ? ` : ${kicked.reason}` : '.'}`
            : errorMessage('ROOM_BANNED')}
        </p>
        <Button asChild variant="outline">
          <Link href="/activities">Revenir aux activités</Link>
        </Button>
      </Card>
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
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Card className="flex h-[65dvh] gap-0 py-0 lg:h-[calc(100dvh-12rem)]">
        {error && (
          <Alert variant="destructive" className="m-3 w-auto">
            <AlertDescription>{errorMessage(error)}</AlertDescription>
          </Alert>
        )}
        <RecoveryNotice recovery={recovered} />
        <MessageList messages={messages} currentUserId={user.id} />
        <TypingIndicator typists={typing.typists.filter((t) => members.some((m) => m.id === t.id))} />
        <MessageForm
          onSend={send}
          onSendImage={sendImage}
          onTyping={typing.startTyping}
          onStopTyping={typing.stopTyping}
          disabled={!online}
        />
      </Card>

      <div className="space-y-4">
        <EnrollmentPanel activityId={roomId} enrollment={enrollment} childOptions={childOptions} />
        <MemberList members={members} action={kickAction} />
        {moderationError && (
          <Alert variant="destructive">
            <AlertDescription>{moderationError}</AlertDescription>
          </Alert>
        )}
        {isDirection && (
          <BannedList
            banned={moderation.banned}
            onUnban={(id) => void moderate(() => moderation.unban(id))}
          />
        )}
      </div>
    </div>
  );
}
