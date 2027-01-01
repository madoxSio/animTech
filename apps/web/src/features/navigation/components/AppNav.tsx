'use client';

import type { AuthUser } from '@animtech/shared';
import {
  CalendarDays,
  CalendarRange,
  HeartPulse,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  Scale,
  Users,
} from 'lucide-react';
import { BottomNav, type NavSection, SideNav } from '@/components/layout/MainNav';
import { useDirectMessages } from '@/features/messages/context/direct-messages-context';

export function AppNav({ user }: { user: AuthUser }) {
  const { unreadTotal } = useDirectMessages();
  const isDirection = user.role === 'direction';

  const sections: NavSection[] = [
    {
      label: 'Animation',
      items: [
        { href: '/activities', label: 'Activités', icon: CalendarDays, primary: true },
        {
          href: '/planning',
          label: 'Planning',
          icon: CalendarRange,
          primary: true,
          views: [
            { href: '/planning', label: 'Semaine' },
            ...(isDirection
              ? [
                  { href: '/planning/team', label: 'Par animateur' },
                  { href: '/planning/review', label: 'À valider' },
                ]
              : [{ href: '/planning/mine', label: 'Mon planning' }]),
          ],
        },
      ],
    },
    {
      label: 'Jeunes',
      items: [
        { href: '/children', label: 'Jeunes', icon: Users },
        {
          href: '/infirmary',
          label: 'Infirmerie',
          icon: HeartPulse,
          views: [
            { href: '/infirmary', label: 'Carnet' },
            { href: '/infirmary/guides', label: 'Fiches réflexes' },
          ],
        },
      ],
    },
    {
      label: 'Équipe',
      items: [
        {
          href: '/messages',
          label: 'Messages',
          icon: MessageCircle,
          badge: unreadTotal,
          ariaLabel: `Messages privés, ${unreadTotal} non lu(s)`,
          primary: true,
        },
        { href: '/news', label: 'Actus', icon: Megaphone, primary: true },
        { href: '/regulations', label: 'Réglementation', icon: Scale },
      ],
    },
    {
      label: 'Pilotage',
      items: isDirection ? [{ href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard }] : [],
    },
  ];

  return (
    <>
      <SideNav sections={sections} />
      <BottomNav sections={sections} />
    </>
  );
}
