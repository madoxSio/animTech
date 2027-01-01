import { PageHeader } from '@/components/layout/PageHeader';
import { RegulationTopic } from '@/features/regulations/components/RegulationTopic';
import { CHECKED_ON, TOPICS } from '@/features/regulations/content';
import { formatDay } from '@/lib/format/date';

export default function RegulationsPage() {
  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        title="Réglementation"
        description={`L'essentiel pour un accueil collectif de mineurs. Vérifié le ${formatDay(CHECKED_ON)} ; en cas de doute, le texte officiel fait foi.`}
      />
      <nav aria-label="Thèmes" className="flex flex-wrap gap-1.5">
        {TOPICS.map((topic) => (
          <a
            key={topic.id}
            href={`#${topic.id}`}
            className="rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {topic.title}
          </a>
        ))}
      </nav>
      {TOPICS.map((topic) => (
        <RegulationTopic key={topic.id} topic={topic} />
      ))}
    </section>
  );
}
