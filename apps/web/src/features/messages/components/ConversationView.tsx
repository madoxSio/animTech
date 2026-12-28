'use client';

import { useEffect, useRef } from 'react';
import { Alert } from '@/components/ui/Alert';
import { useUser } from '@/features/auth/context/user-context';
import { MessageForm } from '@/features/room/components/MessageForm';
import { formatTime } from '@/lib/format/date';
import { errorMessage } from '@/lib/realtime/errors';
import { useConnectionStatus } from '@/lib/realtime/use-connection-status';
import { useConversation } from '../hooks/use-conversation';

export function ConversationView({ withUserId }: { withUserId: string }) {
  const me = useUser();
  const { contact, messages, error, send } = useConversation(withUserId);
  const online = useConnectionStatus() === 'online';
  const bottom = useRef<HTMLLIElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  if (error) return <Alert>{errorMessage(error)}</Alert>;
  return (
    <div className="stack">
      <h2>{contact ? `Conversation avec ${contact.displayName}` : 'Conversation'}</h2>
      <ul className="card chat" aria-label="Messages privés">
        {messages.length === 0 && <li className="muted">Aucun message pour l’instant.</li>}
        {messages.map((m) => (
          <li key={m.id} className={m.from.id === me.id ? 'mine' : ''}>
            <span className="muted">
              {m.from.displayName} · {formatTime(m.sentAt)}
            </span>
            <p>{m.content}</p>
          </li>
        ))}
        <li ref={bottom} />
      </ul>
      <MessageForm onSend={send} disabled={!online} />
    </div>
  );
}
