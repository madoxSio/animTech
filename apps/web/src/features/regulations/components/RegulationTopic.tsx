import { ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Topic } from '../content';

export function RegulationTopic({ topic }: { topic: Topic }) {
  return (
    <Card id={topic.id} className="scroll-mt-20">
      <CardHeader>
        <CardTitle>
          <h3>{topic.title}</h3>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="list-disc space-y-1.5 pl-5">
          {topic.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        {topic.table && (
          <table className="w-full text-left" aria-label={topic.title}>
            <thead className="text-xs text-muted-foreground">
              <tr>
                {topic.table.head.map((cell) => (
                  <th key={cell} scope="col" className="border-b py-1.5 pr-2 font-medium">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topic.table.rows.map(([label, ...cells]) => (
                <tr key={label}>
                  <th scope="row" className="border-b py-1.5 pr-2 font-normal">
                    {label}
                  </th>
                  {cells.map((cell, i) => (
                    <td key={i} className="border-b py-1.5 pr-2 font-medium tabular-nums">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {topic.inApp && <p className="rounded-lg bg-muted px-3 py-2">{topic.inApp}</p>}
        <ul className="space-y-1 text-xs">
          {topic.sources.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                {source.label} <ExternalLink className="size-3 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
