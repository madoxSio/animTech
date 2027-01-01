import type { ActivitySummary, ChildOption } from '@animtech/shared';
import { CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActivityRoom } from '@/features/room/components/ActivityRoom';
import { ApiError, serverFetch } from '@/lib/api/server';
import { formatDateTime } from '@/lib/format/date';

async function loadActivity(id: string): Promise<ActivitySummary> {
  try {
    return await serverFetch<ActivitySummary>(`/activities/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export default async function ActivityRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [activity, childOptions] = await Promise.all([
    loadActivity(id),
    serverFetch<ChildOption[]>('/children'),
  ]);

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1">
        <Link href="/activities" className="text-sm text-muted-foreground hover:text-foreground">
          ← Activités
        </Link>
        <h2 className="text-xl font-semibold tracking-tight">{activity.title}</h2>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDays className="size-4" /> {formatDateTime(activity.startsAt)}
        </p>
        <a href="#inscriptions" className="text-sm font-medium text-primary hover:underline lg:hidden">
          Aller aux inscriptions ↓
        </a>
      </div>
      <ActivityRoom key={activity.id} roomId={activity.id} childOptions={childOptions} />
    </section>
  );
}
