import Link from 'next/link';
import { ConversationView } from '@/features/messages/components/ConversationView';

export default async function ConversationPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  return (
    <section className="stack">
      <Link href="/messages" className="link">
        ← Messages
      </Link>
      <ConversationView key={userId} withUserId={userId} />
    </section>
  );
}
