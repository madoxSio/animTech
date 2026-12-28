'use client';

import type { NewsItem } from '@animtech/shared';
import { type FormEvent, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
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
      <form className="stack" onSubmit={onSubmit} aria-label="Publier une annonce">
        <strong>Publier une annonce</strong>
        <Field label="Titre" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        <label className="field">
          Texte
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} maxLength={2000} />
        </label>
        <Button type="submit" disabled={pending}>
          Publier
        </Button>
        {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}
      </form>
    </Card>
  );
}
