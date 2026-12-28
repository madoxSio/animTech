'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { useDirectMessages } from '../context/direct-messages-context';

export function ContactList() {
  const { contacts } = useDirectMessages();

  if (!contacts) return <p className="muted">Chargement des contacts…</p>;
  return (
    <ul className="card stack contacts" aria-label="Contacts">
      {contacts.map((c) => (
        <li key={c.id} className="row">
          <Link href={`/messages/${c.id}`} className="link">
            {c.displayName}
          </Link>
          <Badge tone="muted">{c.role === 'direction' ? 'Direction' : 'Animateur'}</Badge>
          {c.unread > 0 && (
            <span className="count" aria-label={`${c.unread} non lu(s)`}>
              {c.unread}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
