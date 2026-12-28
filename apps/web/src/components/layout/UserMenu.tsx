'use client';

import type { AuthUser } from '@animtech/shared';
import { LogOut, SunMoon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { http } from '@/lib/api/client';
import { initials } from '@/lib/format/initials';
import { closeEventSource } from '@/lib/realtime/event-stream';
import { closeSocket } from '@/lib/realtime/socket';
import { toggleTheme } from './theme';

const ROLE_LABEL: Record<AuthUser['role'], string> = { animateur: 'Animateur', direction: 'Direction' };

export function UserMenu({ user }: { user: AuthUser }) {
  const router = useRouter();

  async function logout() {
    await http<void>('/auth/logout', { method: 'POST' });
    closeSocket();
    closeEventSource();
    router.replace('/login');
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9 gap-2 px-1.5" aria-label="Mon compte">
          <Avatar className="size-7">
            <AvatarFallback className="bg-primary/15 text-xs text-primary">
              {initials(user.displayName)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden text-sm sm:inline">{user.displayName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>
          <div className="font-medium">{user.displayName}</div>
          <div className="text-xs font-normal text-muted-foreground">
            {ROLE_LABEL[user.role]} · {user.email}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={(e) => (e.preventDefault(), toggleTheme())}>
          <SunMoon /> Changer de thème
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => void logout()}>
          <LogOut /> Déconnexion
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
