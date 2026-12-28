'use client';

import type { AuthUser } from '@animtech/shared';
import { CalendarDays, LayoutDashboard, Megaphone, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentType } from 'react';
import { useDirectMessages } from '@/features/messages/context/direct-messages-context';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  badge?: number;
  ariaLabel?: string;
}

export function MainNav({ user }: { user: AuthUser }) {
  const pathname = usePathname();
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

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-background/95 backdrop-blur md:static md:flex-col md:gap-1 md:border-0 md:bg-transparent md:p-3"
    >
      {items.map(({ href, label, icon: Icon, badge, ariaLabel }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-label={ariaLabel}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground transition-colors md:flex-none md:flex-row md:gap-3 md:rounded-lg md:px-3 md:py-2 md:text-sm',
              active ? 'text-primary md:bg-primary/10' : 'hover:text-foreground md:hover:bg-muted',
            )}
          >
            <span className="relative">
              <Icon className="size-5 md:size-4" />
              {badge ? (
                <span className="absolute -top-1.5 -right-2.5 min-w-4 rounded-full bg-destructive px-1 text-center text-[10px] leading-4 text-white md:hidden">
                  {badge}
                </span>
              ) : null}
            </span>
            <span>{label}</span>
            {badge ? (
              <span className="ml-auto hidden min-w-5 rounded-full bg-destructive px-1.5 text-center text-xs leading-5 text-white md:inline">
                {badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
