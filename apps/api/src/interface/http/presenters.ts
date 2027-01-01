import type {
  ActivityPlanView,
  ActivitySummary,
  AuthoredPlanView,
  AuthUser,
  ChildOption,
  DashboardSnapshot,
  NewsItem,
  NotificationItem,
  SharedPlanningView,
  TeamPlanView,
} from '@animtech/shared';
import type { Dashboard } from '../../application/use-cases/get-dashboard.js';
import type { SharedPlanning } from '../../application/use-cases/get-shared-planning.js';
import type { TeamPlan } from '../../application/use-cases/get-team-plans.js';
import type { AuthoredPlan } from '../../application/use-cases/list-plans-to-review.js';
import type { Activity } from '../../domain/activity/activity.js';
import { type Child, ageAt } from '../../domain/child/child.js';
import type { News } from '../../domain/news/news.js';
import type { Notification } from '../../domain/notification/notification.js';
import type { ActivityPlan } from '../../domain/planning/activity-plan.js';
import type { User } from '../../domain/user/user.js';

export const toAuthUser = (u: User): AuthUser => ({
  id: u.id,
  email: u.email,
  displayName: u.displayName,
  role: u.role,
});

export const toActivitySummary = (a: Activity): ActivitySummary => ({
  id: a.id,
  title: a.title,
  startsAt: a.slot.start.toISOString(),
  endsAt: a.slot.end.toISOString(),
  capacity: a.capacity,
  remainingPlaces: a.remainingPlaces,
  staffCount: a.staffCount,
  status: a.status,
});

export const toChildOption = (c: Child, today: Date): ChildOption => ({
  id: c.id,
  firstName: c.firstName,
  age: ageAt(c, today),
});

export const toNewsItem = (n: News): NewsItem => ({
  id: n.id,
  title: n.title,
  body: n.body,
  publishedAt: n.publishedAt.toISOString(),
});

export const toNotificationItem = (n: Notification): NotificationItem => ({
  id: n.id,
  kind: n.kind,
  text: n.text,
  link: n.link,
  createdAt: n.createdAt.toISOString(),
  read: n.readAt !== null,
});

export const toDashboardSnapshot = (d: Dashboard): DashboardSnapshot => ({
  generatedAt: d.generatedAt.toISOString(),
  online: d.online.map((u) => ({ id: u.id, displayName: u.displayName })),
  activities: d.rows.map((r) => ({
    ...toActivitySummary(r.activity),
    present: r.present,
    messagesToday: r.messagesToday,
  })),
});

export const toActivityPlanView = (p: ActivityPlan): ActivityPlanView => ({
  id: p.id,
  weekStart: p.weekStart,
  status: p.status,
  items: [...p.items],
  reviewComment: p.reviewComment,
  submittedAt: p.submittedAt?.toISOString() ?? null,
  version: p.version,
});

export const toAuthoredPlanView = ({ plan, author }: AuthoredPlan): AuthoredPlanView => ({
  ...toActivityPlanView(plan),
  author: { id: author.id, displayName: author.displayName },
});

export const toSharedPlanningView = (s: SharedPlanning): SharedPlanningView => ({
  weekStart: s.weekStart,
  plans: s.plans.map(toAuthoredPlanView),
  activities: s.activities.map(toActivitySummary),
});

export const toTeamPlanView = ({ author, plan }: TeamPlan): TeamPlanView => ({
  author: { id: author.id, displayName: author.displayName },
  plan: plan && toAuthoredPlanView({ plan, author }),
});
