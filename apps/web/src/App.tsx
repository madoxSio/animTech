import type { HealthReport } from '@animtech/shared';
import { useEffect, useState } from 'react';

export function App() {
  const [health, setHealth] = useState<HealthReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json() as Promise<HealthReport>)
      .then(setHealth)
      .catch((e: unknown) => setError(String(e)));
  }, []);

  return (
    <main style={{ fontFamily: 'system-ui', padding: 24 }}>
      <h1>animTech</h1>
      {error && <p>API injoignable : {error}</p>}
      {!health && !error && <p>Vérification…</p>}
      {health && (
        <ul>
          <li>Statut : {health.status}</li>
          {Object.entries(health.dependencies).map(([name, status]) => (
            <li key={name}>
              {name} : {status}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
