import { type Result, fail, ok } from '../shared/result.js';
import type { User } from '../user/user.js';
import { isInWeek, isWeekStart } from './week.js';

export const PLAN_STATUSES = ['draft', 'submitted', 'approved', 'changes_requested'] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

export const AGE_GROUPS = ['all', '3-5', '6-11', '12-17'] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

export const MAX_ITEMS = 60;
export const MAX_ITEM_TITLE = 120;
export const MAX_ITEM_LOCATION = 80;
export const MAX_ITEM_NOTES = 500;
export const MAX_REVIEW_COMMENT = 500;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface PlanItem {
  readonly id: string;
  readonly day: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly title: string;
  readonly location: string;
  readonly ageGroup: AgeGroup;
  readonly notes: string;
}

export type PlanItemError =
  | 'EMPTY_TITLE'
  | 'TITLE_TOO_LONG'
  | 'LOCATION_TOO_LONG'
  | 'NOTES_TOO_LONG'
  | 'INVALID_TIME'
  | 'DAY_OUTSIDE_WEEK'
  | 'SLOT_OVERLAP'
  | 'TOO_MANY_ITEMS';

export type PlanError =
  | PlanItemError
  | 'FORBIDDEN'
  | 'STALE_VERSION'
  | 'NOT_EDITABLE'
  | 'EMPTY_PLAN'
  | 'NOT_SUBMITTED'
  | 'NOT_REVIEWABLE'
  | 'EMPTY_COMMENT'
  | 'COMMENT_TOO_LONG';

export interface ActivityPlanProps {
  id: string;
  authorId: string;
  weekStart: string;
  status: PlanStatus;
  items: readonly PlanItem[];
  reviewComment: string | null;
  reviewedBy: string | null;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  version: number;
}

const byTime = (a: PlanItem, b: PlanItem) =>
  a.day.localeCompare(b.day) || a.startTime.localeCompare(b.startTime);

function checkItems(items: readonly PlanItem[], weekStart: string): Result<PlanItem[], PlanItemError> {
  if (items.length > MAX_ITEMS) return fail('TOO_MANY_ITEMS');

  const clean = items.map((i) => ({
    ...i,
    title: i.title.trim(),
    location: i.location.trim(),
    notes: i.notes.trim(),
  }));
  for (const item of clean) {
    if (item.title.length === 0) return fail('EMPTY_TITLE');
    if (item.title.length > MAX_ITEM_TITLE) return fail('TITLE_TOO_LONG');
    if (item.location.length > MAX_ITEM_LOCATION) return fail('LOCATION_TOO_LONG');
    if (item.notes.length > MAX_ITEM_NOTES) return fail('NOTES_TOO_LONG');
    if (!TIME.test(item.startTime) || !TIME.test(item.endTime)) return fail('INVALID_TIME');
    if (item.endTime <= item.startTime) return fail('INVALID_TIME');
    if (!isInWeek(item.day, weekStart)) return fail('DAY_OUTSIDE_WEEK');
  }

  clean.sort(byTime);
  const overlap = clean.some((item, i) => {
    const previous = clean[i - 1];
    return previous?.day === item.day && item.startTime < previous.endTime;
  });
  return overlap ? fail('SLOT_OVERLAP') : ok(clean);
}

export class ActivityPlan {
  private constructor(private readonly props: ActivityPlanProps) {}

  static start(input: { id: string; author: User; weekStart: string }): Result<ActivityPlan, PlanError> {
    if (input.author.role !== 'animateur') return fail('FORBIDDEN');
    if (!isWeekStart(input.weekStart)) return fail('DAY_OUTSIDE_WEEK');
    return ok(
      new ActivityPlan({
        id: input.id,
        authorId: input.author.id,
        weekStart: input.weekStart,
        status: 'draft',
        items: [],
        reviewComment: null,
        reviewedBy: null,
        submittedAt: null,
        reviewedAt: null,
        version: 0,
      }),
    );
  }

  static restore(props: ActivityPlanProps): ActivityPlan {
    return new ActivityPlan({ ...props });
  }

  get id() {
    return this.props.id;
  }
  get authorId() {
    return this.props.authorId;
  }
  get weekStart() {
    return this.props.weekStart;
  }
  get status() {
    return this.props.status;
  }
  get items() {
    return this.props.items;
  }
  get reviewComment() {
    return this.props.reviewComment;
  }
  get reviewedBy() {
    return this.props.reviewedBy;
  }
  get submittedAt() {
    return this.props.submittedAt;
  }
  get reviewedAt() {
    return this.props.reviewedAt;
  }
  get version() {
    return this.props.version;
  }
  get isSent() {
    return this.props.status === 'submitted' || this.props.status === 'approved';
  }
  get isEditable() {
    return this.props.status === 'draft' || this.props.status === 'changes_requested';
  }

  canBeEditedBy(user: User): boolean {
    if (user.id === this.props.authorId) return this.isEditable;
    return user.role === 'direction' && this.isSent;
  }

  replaceItems(editor: User, version: number, items: readonly PlanItem[]): Result<ActivityPlan, PlanError> {
    if (editor.id !== this.props.authorId && editor.role !== 'direction') return fail('FORBIDDEN');
    if (version !== this.props.version) return fail('STALE_VERSION');
    if (!this.canBeEditedBy(editor)) return fail('NOT_EDITABLE');
    const checked = checkItems(items, this.props.weekStart);
    if (!checked.ok) return checked;
    if (this.isSent && checked.value.length === 0) return fail('EMPTY_PLAN');
    return ok(this.next({ items: checked.value }));
  }

  submit(author: User, version: number, now: Date): Result<ActivityPlan, PlanError> {
    if (author.id !== this.props.authorId) return fail('FORBIDDEN');
    if (version !== this.props.version) return fail('STALE_VERSION');
    if (!this.isEditable) return fail('NOT_EDITABLE');
    if (this.props.items.length === 0) return fail('EMPTY_PLAN');
    return ok(
      this.next({
        status: 'submitted',
        submittedAt: now,
        reviewComment: null,
        reviewedBy: null,
        reviewedAt: null,
      }),
    );
  }

  withdraw(author: User, version: number): Result<ActivityPlan, PlanError> {
    if (author.id !== this.props.authorId) return fail('FORBIDDEN');
    if (version !== this.props.version) return fail('STALE_VERSION');
    if (this.props.status !== 'submitted') return fail('NOT_SUBMITTED');
    return ok(this.next({ status: 'draft', submittedAt: null }));
  }

  approve(reviewer: User, version: number, now: Date): Result<ActivityPlan, PlanError> {
    if (reviewer.role !== 'direction') return fail('FORBIDDEN');
    if (version !== this.props.version) return fail('STALE_VERSION');
    if (this.props.status !== 'submitted') return fail('NOT_REVIEWABLE');
    return ok(
      this.next({ status: 'approved', reviewComment: null, reviewedBy: reviewer.id, reviewedAt: now }),
    );
  }

  requestChanges(
    reviewer: User,
    version: number,
    comment: string,
    now: Date,
  ): Result<ActivityPlan, PlanError> {
    if (reviewer.role !== 'direction') return fail('FORBIDDEN');
    if (version !== this.props.version) return fail('STALE_VERSION');
    if (!this.isSent) return fail('NOT_REVIEWABLE');
    const reason = comment.trim();
    if (reason.length === 0) return fail('EMPTY_COMMENT');
    if (reason.length > MAX_REVIEW_COMMENT) return fail('COMMENT_TOO_LONG');
    return ok(
      this.next({
        status: 'changes_requested',
        reviewComment: reason,
        reviewedBy: reviewer.id,
        reviewedAt: now,
      }),
    );
  }

  private next(changes: Partial<ActivityPlanProps>): ActivityPlan {
    return new ActivityPlan({ ...this.props, ...changes, version: this.props.version + 1 });
  }
}
