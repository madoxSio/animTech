'use client';

import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '@animtech/shared/limits';
import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import { ImagePlus, Loader2, SendHorizontal } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
    <div className="border-t bg-background/60 p-3">
      <form className="flex items-center gap-2" onSubmit={onSubmit}>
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
              type="button"
              variant="ghost"
              size="icon-lg"
              className="rounded-full text-muted-foreground"
              disabled={disabled || uploading}
              onClick={() => fileInput.current?.click()}
              aria-label="Envoyer une photo"
            >
              {uploading ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
            </Button>
          </>
        )}
        <Input
          aria-label="Message"
          className="h-10 min-w-0 flex-1 rounded-full bg-card px-4"
          placeholder={disabled ? 'Hors ligne : reconnexion en cours…' : 'Écrire un message…'}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (e.target.value.trim()) onTyping?.();
            else onStopTyping?.();
          }}
          onBlur={onStopTyping}
        />
        <Button
          type="submit"
          size="icon-lg"
          className="rounded-full"
          disabled={disabled}
          aria-label="Envoyer"
        >
          <SendHorizontal className="size-5" />
        </Button>
      </form>
      {error && (
        <Alert variant="destructive" className="mt-2">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
