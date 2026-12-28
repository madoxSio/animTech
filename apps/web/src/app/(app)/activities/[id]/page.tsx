import type { ActivitySummary } from '@animtech/shared';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChatRoom } from '@/features/room/ChatRoom';
import { ApiError, serverFetch } from '@/lib/api/server';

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
  const activity = await loadActivity(id);

  return (
    <section className="stack">
      <div className="row">
        <Link href="/activities" className="link">
          ← Activités
        </Link>
        <h2>{activity.title}</h2>
      </div>
      <p className="muted">
        {activity.remainingPlaces} place(s) sur {activity.capacity}
      </p>
      <ChatRoom key={activity.id} roomId={activity.id} />
    </section>
  );
}
