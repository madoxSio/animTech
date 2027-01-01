import type { ActivitySummary, AgeGroup, AuthoredPlanView, PlanItemView } from '@animtech/shared';
import { formatTime } from '@/lib/format/date';
import { dayInParis } from '@/lib/format/week';

export interface BoardEntry {
  id: string;
  day: string;
  startTime: string;
  endTime: string;
  title: string;
  location?: string;
  ageGroup?: AgeGroup;
  notes?: string;
  author?: string | undefined;
  href?: string;
  /** Envoyé par l'animateur, pas encore validé. */
  planned?: boolean;
}

export const fromItem = (item: PlanItemView, author?: string): BoardEntry => ({ ...item, author });

export const fromPlan = (plan: AuthoredPlanView): BoardEntry[] =>
  plan.items.map((item) => ({
    ...fromItem(item, plan.author.displayName),
    planned: plan.status === 'submitted',
  }));

export const fromActivity = (a: ActivitySummary): BoardEntry => ({
  id: a.id,
  day: dayInParis(a.startsAt),
  startTime: formatTime(a.startsAt),
  endTime: formatTime(a.endsAt),
  title: a.title,
  href: `/activities/${a.id}`,
});
