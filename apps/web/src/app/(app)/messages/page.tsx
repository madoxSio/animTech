import { PageHeader } from '@/components/layout/PageHeader';
import { ContactList } from '@/features/messages/components/ContactList';

export default function MessagesPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Messages privés"
        description="Écris à un membre de l’équipe : il le reçoit sur tous ses onglets."
      />
      <ContactList />
    </div>
  );
}
