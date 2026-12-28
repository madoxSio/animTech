'use client';

import { useConnectionStatus } from '@/lib/realtime/use-connection-status';

export function ConnectionBanner() {
  if (useConnectionStatus() !== 'offline') return null;
  return (
    <div className="banner banner-offline" role="status">
      Connexion perdue. Reconnexion automatique en cours…
    </div>
  );
}
