'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { http } from '@/lib/api/client';
import { closeEventSource } from '@/lib/realtime/event-stream';
import { closeSocket } from '@/lib/realtime/socket';

export function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await http<void>('/auth/logout', { method: 'POST' });
    closeSocket();
    closeEventSource();
    router.replace('/login');
    router.refresh();
  }

  return (
    <Button variant="link" onClick={() => void logout()}>
      Déconnexion
    </Button>
  );
}
