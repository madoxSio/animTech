import { ContactList } from '@/features/messages/components/ContactList';

export default function MessagesPage() {
  return (
    <section className="stack">
      <h2>Messages privés</h2>
      <ContactList />
    </section>
  );
}
