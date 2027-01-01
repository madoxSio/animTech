import type {
  ActivityPlanView,
  ActivitySummary,
  AuthoredPlanView,
  AuthUser,
  ChildDocumentItem,
  ChildFile,
  ChildListItem,
  ChildOption,
  CareRecordItem,
  DashboardSnapshot,
  InfirmarySnapshot,
  EnrollmentCandidate,
  NewsItem,
  NotificationItem,
  SharedPlanningView,
  TeamPlanView,
  StaffRef,
} from '@animtech/shared';
import type { ChildFileView } from '../../application/use-cases/get-child-file.js';
import type { Candidate } from '../../application/use-cases/list-candidates.js';
import type { ChildListEntry } from '../../application/use-cases/list-child-files.js';
import type { Dashboard } from '../../application/use-cases/get-dashboard.js';
import type { SharedPlanning } from '../../application/use-cases/get-shared-planning.js';
import type { TeamPlan } from '../../application/use-cases/get-team-plans.js';
import type { AuthoredPlan } from '../../application/use-cases/list-plans-to-review.js';
import type { Infirmary } from '../../application/use-cases/get-infirmary.js';
import type { Activity } from '../../domain/activity/activity.js';
import { type Child, ageAt } from '../../domain/child/child.js';
import { type CareRecord, pendingCalls } from '../../domain/infirmary/care-record.js';
import type { ChildDocument } from '../../domain/child/child-document.js';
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
  lastName: c.lastName,
  age: ageAt(c, today),
});

export const toCandidate = (c: Candidate, today: Date): EnrollmentCandidate => ({
  ...toChildOption(c.child, today),
  refusal: c.refusal,
  conflictTitle: c.conflictTitle,
});

export const toChildListItem = (e: ChildListEntry, today: Date): ChildListItem => ({
  ...toChildOption(e.child, today),
  upcomingCount: e.upcomingCount,
  missing: e.missing,
});

export const toChildDocumentItem = (d: ChildDocument): ChildDocumentItem => ({
  id: d.id,
  kind: d.kind,
  fileName: d.fileName,
  size: d.size,
  uploadedAt: d.uploadedAt.toISOString(),
});

export const toChildFile = (f: ChildFileView, today: Date): ChildFile => ({
  child: { ...toChildOption(f.child, today), birthDate: f.child.birthDate.toISOString().slice(0, 10) },
  record: {
    ...f.record,
    guardians: [...f.record.guardians],
    pickupPersons: [...f.record.pickupPersons],
  },
  missing: f.missing,
  documents: f.documents?.map(toChildDocumentItem) ?? null,
  upcoming: f.upcoming.map(toActivitySummary),
  past: f.past.map(toActivitySummary),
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

const toCareRecordItem = (r: CareRecord, staff: (id: string) => StaffRef): CareRecordItem => ({
  id: r.id,
  childId: r.childId,
  occurredAt: r.occurredAt.toISOString(),
  recordedBy: staff(r.recordedBy),
  circumstances: r.circumstances,
  care: r.care,
  medication: r.medication,
  alert: r.alert,
  followUps: r.followUps.map((f) => ({
    id: f.id,
    kind: f.kind,
    text: f.text,
    author: staff(f.authorId),
    createdAt: f.createdAt.toISOString(),
  })),
  pendingCalls: pendingCalls(r),
});

export const toInfirmarySnapshot = (i: Infirmary): InfirmarySnapshot => {
  const byId = new Map(
    i.staff.map((u): [string, StaffRef] => [u.id, { id: u.id, displayName: u.displayName }]),
  );
  const staff = (id: string) => byId.get(id) ?? { id, displayName: 'Inconnu' };
  return { info: i.info, records: i.records.map((r) => toCareRecordItem(r, staff)) };
};
