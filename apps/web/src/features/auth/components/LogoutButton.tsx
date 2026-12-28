'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { http } from '@/lib/api/client';
import { closeSocket } from '@/lib/realtime/socket';

export function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await http<void>('/auth/logout', { method: 'POST' });
    closeSocket();
    router.replace('/login');
    router.refresh();
  }

  return (
    <Button variant="link" onClick={() => void logout()}>
      Déconnexion
    </Button>
  );
}
