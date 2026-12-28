'use client';

import { type FormEvent, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { SocketError, errorMessage } from '@/lib/realtime/errors';

interface MessageFormProps {
  onSend: (content: string) => Promise<void>;
  onTyping?: () => void;
  onStopTyping?: () => void;
  disabled?: boolean;
}

export function MessageForm({ onSend, onTyping, onStopTyping, disabled = false }: MessageFormProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const content = draft;
    try {
      await onSend(content);
      onStopTyping?.();
      setDraft((current) => (current === content ? '' : current));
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
          placeholder={disabled ? 'Hors ligne : reconnexion en cours…' : 'Écrire un message…'}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (e.target.value.trim()) onTyping?.();
            else onStopTyping?.();
          }}
          onBlur={onStopTyping}
          style={{ flex: 1 }}
        />
        <Button type="submit" disabled={disabled}>
          Envoyer
        </Button>
      </form>
      {error && <Alert>{error}</Alert>}
    </>
  );
}
