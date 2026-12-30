'use client';

import type { NewsItem } from '@animtech/shared';
import { Megaphone } from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/lib/format/date';
import { useServerEvent } from '@/lib/realtime/event-stream';

export function NewsFeed({ initial }: { initial: NewsItem[] }) {
  const [news, setNews] = useState(initial);

  useServerEvent('news:snapshot', setNews);
  useServerEvent('news', (item) =>
    setNews((prev) => (prev.some((n) => n.id === item.id) ? prev : [item, ...prev])),
  );

  return (
    <ul className="space-y-3" aria-label="Actualités">
      {news.length === 0 && <li className="text-sm text-muted-foreground">Aucune actualité.</li>}
      {news.map((n) => (
        <li key={n.id} className="animate-in fade-in slide-in-from-top-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Megaphone className="size-4 text-primary" />
                {n.title}
              </CardTitle>
              <CardDescription>{formatDateTime(n.publishedAt)}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line">{n.body}</p>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
