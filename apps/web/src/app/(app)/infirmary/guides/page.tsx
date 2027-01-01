import { PageHeader } from '@/components/layout/PageHeader';
import { EmergencyCard } from '@/features/infirmary/components/EmergencyCard';
import { GuideCard } from '@/features/infirmary/components/GuideCard';
import { GUIDES } from '@/features/infirmary/guides';

export default function GuidesPage() {
  return (
    <section>
      <PageHeader title="Fiches réflexes" description="Les bons gestes, étape par étape." />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-4">
          {GUIDES.map((guide) => (
            <GuideCard key={guide.id} guide={guide} />
          ))}
        </div>
        <div>
          <EmergencyCard />
        </div>
      </div>
    </section>
  );
}
