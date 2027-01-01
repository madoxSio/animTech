import type { AuthUser } from '@animtech/shared';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export type PlanningTab = 'shared' | 'mine' | 'team' | 'review';

export function PlanningTabs({
  user,
  active,
  week,
  toReview = 0,
}: {
  user: AuthUser;
  active: PlanningTab;
  week?: string;
  toReview?: number;
}) {
  const query = week ? `?week=${week}` : '';
  const tabs = [
    { id: 'shared', href: `/planning${query}`, label: 'Semaine' },
    ...(user.role === 'direction'
      ? [
          { id: 'team', href: `/planning/team${query}`, label: 'Par animateur' },
          { id: 'review', href: '/planning/review', label: `À valider (${toReview})` },
        ]
      : [{ id: 'mine', href: `/planning/mine${query}`, label: 'Mon planning' }]),
  ];

  return (
    <nav aria-label="Vues du planning" className="flex gap-1 rounded-lg bg-muted p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.id === active ? 'page' : undefined}
          className={cn(
            'rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground',
            tab.id === active ? 'bg-background text-foreground shadow-sm' : 'hover:text-foreground',
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
