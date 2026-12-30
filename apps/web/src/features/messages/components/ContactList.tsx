'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { initials } from '@/lib/format/initials';
import { useDirectMessages } from '../context/direct-messages-context';

export function ContactList() {
  const { contacts } = useDirectMessages();

  if (!contacts) {
    return (
      <Card className="gap-3 p-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </Card>
    );
  }

  return (
    <Card className="gap-0 py-0">
      <ul className="divide-y" aria-label="Contacts">
        {contacts.map((c) => (
          <li key={c.id}>
            <Link href={`/messages/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/60">
              <Avatar className="size-10">
                <AvatarFallback className="bg-primary/10 text-primary">
                  {initials(c.displayName)}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{c.displayName}</span>
                <span className="block text-xs text-muted-foreground">
                  {c.role === 'direction' ? 'Direction' : 'Animateur'}
                </span>
              </span>
              {c.unread > 0 && (
                <span
                  className="min-w-5 rounded-full bg-primary px-1.5 text-center text-xs leading-5 text-primary-foreground"
                  aria-label={`${c.unread} non lu(s)`}
                >
                  {c.unread}
                </span>
              )}
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
