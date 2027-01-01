import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { addDays, formatWeek, today, weekStartOf } from '@/lib/format/week';

export function WeekNav({ path, week }: { path: string; week: string }) {
  const current = weekStartOf(today());

  return (
    <div className="mb-4 flex items-center gap-2">
      <Button asChild variant="outline" size="icon-lg">
        <Link href={`${path}?week=${addDays(week, -7)}`} aria-label="Semaine précédente">
          <ChevronLeft />
        </Link>
      </Button>
      <Button asChild variant="outline" size="icon-lg">
        <Link href={`${path}?week=${addDays(week, 7)}`} aria-label="Semaine suivante">
          <ChevronRight />
        </Link>
      </Button>
      <h3 className="min-w-0 flex-1 text-sm font-semibold md:text-base">Semaine du {formatWeek(week)}</h3>
      {week !== current && (
        <Button asChild variant="ghost" size="sm">
          <Link href={path}>Cette semaine</Link>
        </Button>
      )}
    </div>
  );
}
