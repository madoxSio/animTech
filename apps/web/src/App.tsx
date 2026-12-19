import { ActivitiesPage } from './features/activities/ActivitiesPage';
import { LoginPage } from './features/auth/LoginPage';
import { useAuth } from './features/auth/auth-context';

export function App() {
  const { user, loading, logout } = useAuth();

  if (loading) return <p className="center">Chargement…</p>;
  if (!user) return <LoginPage />;

  return (
    <div className="layout">
      <header className="row">
        <strong>animTech</strong>
        <span className="muted">
          {user.displayName} · {user.role}
        </span>
        <button className="link" onClick={() => void logout()}>
          Déconnexion
        </button>
      </header>
      <main>
        <h2>Activités</h2>
        <ActivitiesPage />
      </main>
    </div>
  );
}
