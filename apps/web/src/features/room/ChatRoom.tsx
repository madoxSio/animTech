'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useUser } from '../auth/user-context';
import { useRoom } from './use-room';

const ERRORS: Record<string, string> = {
  EMPTY_MESSAGE: 'Le message est vide.',
  MESSAGE_TOO_LONG: 'Le message est trop long.',
  NOT_IN_ROOM: "Tu n'es plus dans ce salon.",
  ROOM_NOT_FOUND: 'Ce salon n’existe pas.',
};

const timeFormat = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });

export function ChatRoom({ roomId }: { roomId: string }) {
  const user = useUser();
  const { messages, members, error, send } = useRoom(roomId);
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const bottom = useRef<HTMLLIElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await send(draft);
      setDraft('');
      setSendError(null);
    } catch (err) {
      setSendError(ERRORS[(err as Error).message] ?? 'Envoi impossible.');
    }
  }

  return (
    <div className="stack">
      {error && <p className="error">{ERRORS[error] ?? error}</p>}

      <div className="card">
        <strong>En ligne ({members.length})</strong>
        <ul className="members" aria-label="Membres en ligne">
          {members.map((m) => (
            <li key={m.id}>● {m.displayName}</li>
          ))}
        </ul>
      </div>

      <ul className="card chat" aria-label="Messages">
        {messages.length === 0 && <li className="muted">Aucun message pour l’instant.</li>}
        {messages.map((m) => (
          <li key={m.id} className={m.author.id === user.id ? 'mine' : ''}>
            <span className="muted">
              {m.author.displayName} · {timeFormat.format(new Date(m.sentAt))}
            </span>
            <p>{m.content}</p>
          </li>
        ))}
        <li ref={bottom} />
      </ul>

      <form className="row" onSubmit={onSubmit}>
        <input
          aria-label="Message"
          placeholder="Écrire un message…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          style={{ flex: 1 }}
        />
        <button type="submit">Envoyer</button>
      </form>
      {sendError && <p className="error">{sendError}</p>}
    </div>
  );
}
