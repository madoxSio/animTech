import type { ChildFile } from '@animtech/shared';
import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDay } from '@/lib/format/date';
import { fullName } from '@/lib/search';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card role="region" aria-label={title}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Lines({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[11rem_1fr]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="whitespace-pre-line">{value || 'Non renseigné'}</dd>
        </div>
      ))}
    </dl>
  );
}

const yesNo = (value: boolean | null) => (value === null ? '' : value ? 'Oui' : 'Non');

const Phone = ({ number }: { number: string }) => (
  <a href={`tel:${number.replace(/[^\d+]/g, '')}`} className="font-medium text-primary hover:underline">
    {number}
  </a>
);

export function ChildRecordView({ file, isDirection }: { file: ChildFile; isDirection: boolean }) {
  const { child, record } = file;
  const { health, permissions } = record;

  return (
    <>
      <Section title="Santé">
        <Lines
          rows={[
            ['Allergies', health.allergies],
            ['Traitement en cours', health.treatment],
            ['Régime alimentaire', health.diet],
            ['Conduite à tenir', health.instructions],
            ["PAI (projet d'accueil individualisé)", yesNo(health.hasCarePlan)],
            ['Médecin traitant', health.doctorName],
            ['Téléphone du médecin', health.doctorPhone && <Phone number={health.doctorPhone} />],
          ]}
        />
      </Section>

      <Section title="Responsables légaux">
        {record.guardians.length === 0 && <p className="text-muted-foreground">Non renseigné</p>}
        <ul className="space-y-3">
          {record.guardians.map((g, i) => (
            <li key={i}>
              <p className="font-medium">{fullName(g)}</p>
              <p className="flex flex-wrap gap-x-4">
                {g.mobilePhone && <Phone number={g.mobilePhone} />}
                {g.homePhone && <Phone number={g.homePhone} />}
              </p>
              {g.email && <p>{g.email}</p>}
              {(g.address || g.city) && (
                <p className="text-muted-foreground">
                  {[g.address, `${g.postalCode} ${g.city}`.trim()].filter(Boolean).join(', ')}
                </p>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Personnes autorisées à venir chercher le jeune">
        {record.pickupPersons.length === 0 && <p className="text-muted-foreground">Non renseigné</p>}
        <ul className="space-y-2">
          {record.pickupPersons.map((p, i) => (
            <li key={i} className="flex flex-wrap gap-x-3">
              <span className="font-medium">{fullName(p)}</span>
              {p.relationship && <span className="text-muted-foreground">{p.relationship}</span>}
              <Phone number={p.phone} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Autorisations">
        <Lines
          rows={[
            ['Rentrer seul', yesNo(permissions.leavesAlone)],
            ['Photos et vidéos', yesNo(permissions.photos)],
            ["Soins d'urgence", yesNo(permissions.emergencyCare)],
          ]}
        />
      </Section>

      <Section title="Renseignements">
        <Lines
          rows={[
            ['Date de naissance', formatDay(child.birthDate)],
            ['Sexe', record.sex === 'F' ? 'Fille' : record.sex === 'M' ? 'Garçon' : ''],
            ['École', record.school],
            ['Classe', record.schoolClass],
            ...(isDirection
              ? ([
                  ['Lieu de naissance', record.birthPlace],
                  ['Assurance', record.insurance.company],
                  ['N° de police', record.insurance.policyNumber],
                ] as [string, ReactNode][])
              : []),
          ]}
        />
      </Section>
    </>
  );
}
