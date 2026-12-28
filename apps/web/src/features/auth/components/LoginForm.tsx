'use client';

import type { AuthUser } from '@animtech/shared';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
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
    <Card>
      <form className="stack" onSubmit={onSubmit}>
        <h1>animTech</h1>
        <Field
          label="Email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Field
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <Alert>{error}</Alert>}
        <Button type="submit" disabled={pending}>
          {pending ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>
    </Card>
  );
}
