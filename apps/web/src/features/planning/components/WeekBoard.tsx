import { MapPin, MessagesSquare, User } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatDay, today, weekDays } from '@/lib/format/week';
import { cn } from '@/lib/utils';
import type { BoardEntry } from '../lib/entries';
import { AGE_GROUPS } from '../lib/labels';

interface WeekBoardProps {
  week: string;
  entries: BoardEntry[];
  onlyDay?: string | null;
  dayAction?: ((day: string) => ReactNode) | undefined;
  onSelect?: ((id: string) => void) | undefined;
}

const byTime = (a: BoardEntry, b: BoardEntry) => a.startTime.localeCompare(b.startTime);

export function WeekBoard({ week, entries, onlyDay = null, dayAction, onSelect }: WeekBoardProps) {
  const now = today();
  const days = weekDays(week).filter((day, i) =>
    onlyDay ? day === onlyDay : i < 5 || dayAction !== undefined || entries.some((e) => e.day === day),
  );

  return (
    <ol
      className={cn(
        'grid gap-3',
        days.length === 7 && 'lg:grid-cols-7',
        days.length === 6 && 'lg:grid-cols-6',
        days.length === 5 && 'lg:grid-cols-5',
      )}
    >
      {days.map((day) => {
        const list = entries.filter((e) => e.day === day).sort(byTime);
        return (
          <li key={day} aria-label={formatDay(day)} className="flex min-w-0 flex-col gap-2">
            <div
              className={cn(
                'flex min-h-8 items-center justify-between border-b pb-1 text-sm font-semibold capitalize',
                day === now && 'border-primary text-primary',
              )}
            >
              {formatDay(day)}
              {dayAction?.(day)}
            </div>
            {list.length === 0 && <p className="text-xs text-muted-foreground">Rien de prévu</p>}
            {list.map((entry) => (
              <EntryCard key={entry.id} entry={entry} onSelect={onSelect} />
            ))}
          </li>
        );
      })}
    </ol>
  );
}

function EntryCard({
  entry: e,
  onSelect,
}: {
  entry: BoardEntry;
  onSelect?: ((id: string) => void) | undefined;
}) {
  const className = cn(
    'block w-full space-y-1 rounded-lg border-l-4 bg-card p-2.5 text-left text-sm ring-1 ring-foreground/10',
    e.href ? 'border-l-warning' : 'border-l-primary',
    e.planned && 'border border-l-4 border-dashed border-l-primary bg-transparent ring-0',
    (e.href || onSelect) && 'transition-shadow hover:shadow-md',
  );
  const content = (
    <>
      <span className="block text-xs font-medium text-muted-foreground tabular-nums">
        {e.startTime} - {e.endTime}
        {e.planned && ' (à valider)'}
      </span>
      <span className="block font-semibold break-words">{e.title}</span>
      {e.author && <Detail icon={<User />}>{e.author}</Detail>}
      {e.location && <Detail icon={<MapPin />}>{e.location}</Detail>}
      {e.ageGroup && <span className="block text-xs text-muted-foreground">{AGE_GROUPS[e.ageGroup]}</span>}
      {e.notes && <span className="block text-xs break-words whitespace-pre-line">{e.notes}</span>}
      {e.href && <Detail icon={<MessagesSquare />}>Salon et inscriptions</Detail>}
    </>
  );

  if (e.href)
    return (
      <Link href={e.href} className={className}>
        {content}
      </Link>
    );
  if (onSelect)
    return (
      <button type="button" className={className} onClick={() => onSelect(e.id)}>
        {content}
      </button>
    );
  return <div className={className}>{content}</div>;
}

function Detail({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1 text-xs text-muted-foreground [&_svg]:size-3 [&_svg]:shrink-0">
      {icon}
      <span className="min-w-0 break-words">{children}</span>
    </span>
  );
}
