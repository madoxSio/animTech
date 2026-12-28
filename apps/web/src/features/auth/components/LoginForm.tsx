'use client';

import type { AuthUser } from '@animtech/shared';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { HttpError, http } from '@/lib/api/client';

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      await http<AuthUser>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      router.replace('/activities');
      router.refresh();
    } catch (err) {
      setError(
        err instanceof HttpError && err.status === 401 ? 'Identifiants invalides' : 'Serveur injoignable',
      );
      setPending(false);
    }
  }

  return (
    <form className="card stack" onSubmit={onSubmit}>
      <h1>animTech</h1>
      <label>
        Email
        <input
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </label>
      <label>
        Mot de passe
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={pending}>
        {pending ? 'Connexion…' : 'Se connecter'}
      </button>
    </form>
  );
}
