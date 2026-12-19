import { type FormEvent, useState } from 'react';
import { HttpError } from '../../api/http';
import { useAuth } from './auth-context';

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      await login({ email, password });
    } catch (err) {
      setError(
        err instanceof HttpError && err.status === 401 ? 'Identifiants invalides' : 'Serveur injoignable',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="center">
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
    </main>
  );
}
