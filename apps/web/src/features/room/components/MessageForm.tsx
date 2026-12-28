'use client';

import { type FormEvent, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { SocketError, errorMessage } from '@/lib/realtime/errors';

export function MessageForm({ onSend }: { onSend: (content: string) => Promise<void> }) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await onSend(draft);
      setDraft('');
      setError(null);
    } catch (err) {
      setError(errorMessage(err instanceof SocketError ? err.code : 'TIMEOUT'));
    }
  }

  return (
    <>
      <form className="row" onSubmit={onSubmit}>
        <input
          aria-label="Message"
          placeholder="Écrire un message…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          style={{ flex: 1 }}
        />
        <Button type="submit">Envoyer</Button>
      </form>
      {error && <Alert>{error}</Alert>}
    </>
  );
}
