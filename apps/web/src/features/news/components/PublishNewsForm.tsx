'use client';

import type { NewsItem } from '@animtech/shared';
import { type FormEvent, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { HttpError, http } from '@/lib/api/client';

const ERRORS: Record<string, string> = {
  EMPTY_TITLE: 'Le titre est vide.',
  TITLE_TOO_LONG: 'Le titre est trop long (120 caractères max).',
  EMPTY_BODY: 'Le texte est vide.',
  BODY_TOO_LONG: 'Le texte est trop long (2000 caractères max).',
};

export function PublishNewsForm() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await http<NewsItem>('/news', { method: 'POST', body: JSON.stringify({ title, body }) });
      setTitle('');
      setBody('');
      setFeedback({ tone: 'info', text: 'Annonce publiée.' });
    } catch (err) {
      const code = err instanceof HttpError ? err.body?.error : undefined;
      setFeedback({ tone: 'error', text: (code && ERRORS[code]) ?? 'Publication impossible.' });
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Publier une annonce</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={onSubmit} aria-label="Publier une annonce">
          <div className="space-y-2">
            <Label htmlFor="news-title">Titre</Label>
            <Input id="news-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="news-body">Texte</Label>
            <Textarea
              id="news-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              maxLength={2000}
            />
          </div>
          <div className="flex items-center justify-end gap-3">
            {feedback && (
              <Alert
                variant={feedback.tone === 'error' ? 'destructive' : 'default'}
                role={feedback.tone === 'error' ? 'alert' : 'status'}
                className="flex-1"
              >
                <AlertDescription>{feedback.text}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={pending}>
              Publier
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
