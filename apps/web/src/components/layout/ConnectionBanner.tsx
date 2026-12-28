'use client';

import { WifiOff } from 'lucide-react';
import { useConnectionStatus } from '@/lib/realtime/use-connection-status';

export function ConnectionBanner() {
  if (useConnectionStatus() !== 'offline') return null;
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-warning/20 px-4 py-2 text-sm text-foreground"
    >
      <WifiOff className="size-4" />
      Connexion perdue. Reconnexion automatique en cours…
    </div>
  );
}
