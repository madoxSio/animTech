'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { formatTime } from '@/lib/format/date';
import { useNotifications } from '../context/notifications-context';

export function NotificationBell() {
  const { items, unread, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);

  function toggle() {
    setOpen((o) => !o);
    if (!open && unread > 0) void markAllRead();
  }

  return (
    <div className="bell">
      <Button
        variant="secondary"
        aria-expanded={open}
        aria-label={`Notifications, ${unread} non lue(s)`}
        onClick={toggle}
      >
        🔔 {unread > 0 && <span className="count">{unread}</span>}
      </Button>
      {open && (
        <ul className="card bell-menu" aria-label="Notifications">
          {items.length === 0 && <li className="muted">Aucune notification.</li>}
          {items.map((n) => (
            <li key={n.id} className={n.read ? '' : 'unread'}>
              <Link href={n.link} onClick={() => setOpen(false)}>
                {n.text}
                <span className="muted"> · {formatTime(n.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
