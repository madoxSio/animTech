'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { ChatBubble } from '@/components/chat/ChatBubble';
import { ChatScroller } from '@/components/chat/ChatScroller';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useUser } from '@/features/auth/context/user-context';
import { MessageForm } from '@/features/room/components/MessageForm';
import { formatTime } from '@/lib/format/date';
import { initials } from '@/lib/format/initials';
import { errorMessage } from '@/lib/realtime/errors';
import { useConnectionStatus } from '@/lib/realtime/use-connection-status';
import { useConversation } from '../hooks/use-conversation';

export function ConversationView({ withUserId }: { withUserId: string }) {
  const me = useUser();
  const { contact, messages, error, send } = useConversation(withUserId);
  const online = useConnectionStatus() === 'online';

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{errorMessage(error)}</AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="mx-auto flex h-[calc(100dvh-10rem)] max-w-3xl gap-0 py-0 md:h-[calc(100dvh-8rem)]">
      <div className="flex items-center gap-3 border-b px-3 py-2.5">
        <Button asChild variant="ghost" size="icon-sm">
          <Link href="/messages" aria-label="← Messages">
            <ArrowLeft />
          </Link>
        </Button>
        <Avatar className="size-9">
          <AvatarFallback className="bg-primary/10 text-primary">
            {contact ? initials(contact.displayName) : '…'}
          </AvatarFallback>
        </Avatar>
        <h2 className="font-semibold">
          {contact ? `Conversation avec ${contact.displayName}` : 'Conversation'}
        </h2>
      </div>
      <ChatScroller label="Messages privés" watch={messages} className="flex-1">
        {messages.length === 0 && (
          <li className="m-auto text-sm text-muted-foreground">Aucun message pour l’instant.</li>
        )}
        {messages.map((m) => (
          <ChatBubble
            key={m.id}
            mine={m.from.id === me.id}
            author={m.from.displayName}
            time={formatTime(m.sentAt)}
            showAuthor={false}
          >
            <p className="break-words whitespace-pre-wrap">{m.content}</p>
          </ChatBubble>
        ))}
      </ChatScroller>
      <MessageForm onSend={send} disabled={!online} />
    </Card>
  );
}
