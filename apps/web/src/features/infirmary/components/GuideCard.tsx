import { TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Guide } from '../guides';

export function GuideCard({ guide }: { guide: Guide }) {
  return (
    <Card id={guide.id} role="article" aria-label={guide.title}>
      <CardHeader>
        <CardTitle>{guide.title}</CardTitle>
        <CardAction>
          <Badge variant="secondary">{guide.audience}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert variant="destructive" role="note">
          <TriangleAlert />
          <AlertTitle>Urgence</AlertTitle>
          <AlertDescription>{guide.urgent}</AlertDescription>
        </Alert>
        <Button asChild variant="destructive" className="w-full sm:w-auto">
          <a href="tel:15">Appeler le 15</a>
        </Button>
        <ol className="grid gap-3 sm:grid-cols-2">
          {guide.steps.map((step, index) => (
            <li key={step.title} className="flex gap-3 rounded-lg border p-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {index + 1}
              </span>
              <div className="space-y-1">
                <p className="font-medium">{step.title}</p>
                <p className="text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="text-xs text-muted-foreground">{guide.sources}</p>
      </CardContent>
    </Card>
  );
}
