import { ConversationView } from '@/features/messages/components/ConversationView';

export default async function ConversationPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  return <ConversationView key={userId} withUserId={userId} />;
}
