'use client';

import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '@animtech/shared/limits';
import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { SocketError, errorMessage } from '@/lib/realtime/errors';

interface MessageFormProps {
  onSend: (content: string) => Promise<void>;
  onSendImage?: (file: File) => Promise<void>;
  onTyping?: () => void;
  onStopTyping?: () => void;
  disabled?: boolean;
}

export function MessageForm({
  onSend,
  onSendImage,
  onTyping,
  onStopTyping,
  disabled = false,
}: MessageFormProps) {
  const [draft, setDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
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

  async function onPickImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onSendImage) return;
    if (!(IMAGE_TYPES as readonly string[]).includes(file.type))
      return setError(errorMessage('IMAGE_TYPE_NOT_ALLOWED'));
    if (file.size > MAX_IMAGE_BYTES) return setError(errorMessage('IMAGE_TOO_LARGE'));

    setUploading(true);
    try {
      await onSendImage(file);
      setError(null);
    } catch (err) {
      setError(errorMessage(err instanceof SocketError ? err.code : 'TIMEOUT'));
    } finally {
      setUploading(false);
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
          style={{ flex: 1, minWidth: 0 }}
        />
        {onSendImage && (
          <>
            <input
              ref={fileInput}
              type="file"
              accept={IMAGE_TYPES.join(',')}
              aria-label="Photo à envoyer"
              hidden
              onChange={onPickImage}
            />
            <Button
              variant="secondary"
              disabled={disabled || uploading}
              onClick={() => fileInput.current?.click()}
              aria-label="Envoyer une photo"
            >
              {uploading ? '…' : '📷'}
            </Button>
          </>
        )}
        <Button type="submit" disabled={disabled}>
          Envoyer
        </Button>
      </form>
      {error && <Alert>{error}</Alert>}
    </>
  );
}
