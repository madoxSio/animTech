'use client';

import type { AuthUser } from '@animtech/shared';
import { CalendarDays, LayoutDashboard, Megaphone, MessageCircle } from 'lucide-react';
import { MainNav, type NavItem } from '@/components/layout/MainNav';
import { useDirectMessages } from '@/features/messages/context/direct-messages-context';

export function AppNav({ user }: { user: AuthUser }) {
  const { unreadTotal } = useDirectMessages();

  const items: NavItem[] = [
    { href: '/activities', label: 'Activités', icon: CalendarDays },
    {
      href: '/messages',
      label: 'Messages',
      icon: MessageCircle,
      badge: unreadTotal,
      ariaLabel: `Messages privés, ${unreadTotal} non lu(s)`,
    },
    { href: '/news', label: 'Actus', icon: Megaphone },
    ...(user.role === 'direction'
      ? [{ href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard }]
      : []),
  ];

  return <MainNav items={items} />;
}
