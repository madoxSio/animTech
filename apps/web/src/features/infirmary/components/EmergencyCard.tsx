import { Phone } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const NUMBERS = [
  { label: 'SAMU (avis médical)', number: '15' },
  { label: 'Pompiers', number: '18' },
  { label: 'Urgence européen', number: '112' },
  { label: 'Centre antipoison (Île-de-France)', number: '01 40 05 48 48' },
];

const RULES = [
  'Tout soin, même bénin, est noté immédiatement.',
  'Aucun médicament sans PAI valide et ordonnance médicale.',
  'Coup à la tête, saignement persistant ou état léthargique : prévenir immédiatement le SAMU, la direction et la famille.',
];

export function EmergencyCard() {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Urgences</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="space-y-1" aria-label="Numéros d’urgence">
          {NUMBERS.map(({ label, number }) => (
            <li key={number}>
              <a
                href={`tel:${number.replaceAll(' ', '')}`}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted"
              >
                <Phone className="size-4 shrink-0 text-destructive" />
                <span className="flex-1">{label}</span>
                <strong className="whitespace-nowrap tabular-nums">{number}</strong>
              </a>
            </li>
          ))}
        </ul>
        <ol className="list-decimal space-y-1 pl-5 text-xs text-muted-foreground" aria-label="Consignes">
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
