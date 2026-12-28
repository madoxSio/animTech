import type { ActivitySummary, ChildOption } from '@animtech/shared';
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
    <section className="stack">
      <div className="row">
        <Link href="/activities" className="link">
          ← Activités
        </Link>
        <h2>{activity.title}</h2>
      </div>
      <p className="muted">{formatDateTime(activity.startsAt)}</p>
      <ActivityRoom key={activity.id} roomId={activity.id} childOptions={childOptions} />
    </section>
  );
}
