'use client';

import type { NewsItem } from '@animtech/shared';
import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { formatDateTime } from '@/lib/format/date';
import { useServerEvent } from '@/lib/realtime/event-stream';

export function NewsFeed({ initial }: { initial: NewsItem[] }) {
  const [news, setNews] = useState(initial);

  useServerEvent('news:snapshot', setNews);
  useServerEvent('news', (item) =>
    setNews((prev) => (prev.some((n) => n.id === item.id) ? prev : [item, ...prev])),
  );

  return (
    <ul className="stack" aria-label="Actualités">
      {news.length === 0 && <li className="muted">Aucune actualité.</li>}
      {news.map((n) => (
        <li key={n.id}>
          <Card>
            <strong>{n.title}</strong>
            <p className="muted">{formatDateTime(n.publishedAt)}</p>
            <p className="pre">{n.body}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}
