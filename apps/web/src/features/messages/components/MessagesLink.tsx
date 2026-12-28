'use client';

import Link from 'next/link';
import { useDirectMessages } from '../context/direct-messages-context';

export function MessagesLink() {
  const { unreadTotal } = useDirectMessages();
  return (
    <Link href="/messages" aria-label={`Messages privés, ${unreadTotal} non lu(s)`}>
      Messages {unreadTotal > 0 && <span className="count">{unreadTotal}</span>}
    </Link>
  );
}
