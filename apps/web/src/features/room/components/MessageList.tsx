'use client';

import type { ChatMessage } from '@animtech/shared';
import { ChatBubble } from '@/components/chat/ChatBubble';
import { ChatScroller } from '@/components/chat/ChatScroller';
import { formatTime } from '@/lib/format/date';

export function MessageList({ messages, currentUserId }: { messages: ChatMessage[]; currentUserId: string }) {
  return (
    <ChatScroller label="Messages" watch={messages} className="flex-1">
      {messages.length === 0 && (
        <li className="m-auto text-sm text-muted-foreground">
          Aucun message pour l’instant. Lance la discussion !
        </li>
      )}
      {messages.map((m, i) => (
        <ChatBubble
          key={m.id}
          mine={m.author.id === currentUserId}
          author={m.author.displayName}
          time={formatTime(m.sentAt)}
          showAuthor={messages[i - 1]?.author.id !== m.author.id}
        >
          {m.image && (
            <img
              src={m.image.url}
              alt={`Photo envoyée par ${m.author.displayName}`}
              className="mb-1 max-h-60 max-w-full rounded-lg"
            />
          )}
          {m.content && <p className="break-words whitespace-pre-wrap">{m.content}</p>}
        </ChatBubble>
      ))}
    </ChatScroller>
  );
}
