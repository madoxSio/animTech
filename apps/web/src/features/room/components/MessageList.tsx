'use client';

import type { ChatMessage } from '@animtech/shared';
import { useEffect, useRef } from 'react';
import { formatTime } from '@/lib/format/date';

export function MessageList({ messages, currentUserId }: { messages: ChatMessage[]; currentUserId: string }) {
  const bottom = useRef<HTMLLIElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  return (
    <ul className="card chat" aria-label="Messages">
      {messages.length === 0 && <li className="muted">Aucun message pour l’instant.</li>}
      {messages.map((m) => (
        <li key={m.id} className={m.author.id === currentUserId ? 'mine' : ''}>
          <span className="muted">
            {m.author.displayName} · {formatTime(m.sentAt)}
          </span>
          {m.image && (
            <img src={m.image.url} alt={`Photo envoyée par ${m.author.displayName}`} className="chat-image" />
          )}
          {m.content && <p>{m.content}</p>}
        </li>
      ))}
      <li ref={bottom} />
    </ul>
  );
}
