import { type Child, ageAt } from '../child/child.js';
import { type Result, fail, ok } from '../shared/result.js';
import type { TimeSlot } from '../shared/time-slot.js';
import { requiredStaff } from './supervision.js';

export type ActivityStatus = 'open' | 'closed';

export type EnrollmentRefusal =
  | 'ACTIVITY_CLOSED'
  | 'ACTIVITY_FULL'
  | 'ALREADY_ENROLLED'
  | 'SCHEDULE_CONFLICT'
  | 'SUPERVISION_RATIO_EXCEEDED';

export type UnenrollmentRefusal = 'ACTIVITY_CLOSED' | 'NOT_ENROLLED';

export interface Enrollment {
  readonly childId: string;
  readonly age: number;
  readonly enrolledBy: string;
  readonly enrolledAt: Date;
}

export interface ActivityProps {
  id: string;
  title: string;
  slot: TimeSlot;
  capacity: number;
  staffCount: number;
  status: ActivityStatus;
  enrollments: Enrollment[];
  version: number;
}

export class Activity {
  private constructor(private readonly props: ActivityProps) {}

  static restore(props: ActivityProps): Activity {
    if (props.capacity < 1) throw new RangeError('La capacité doit être positive');
    if (props.staffCount < 0) throw new RangeError("L'encadrement ne peut pas être négatif");
    return new Activity({ ...props, enrollments: [...props.enrollments] });
  }

  get id() {
    return this.props.id;
  }
  get title() {
    return this.props.title;
  }
  get slot() {
    return this.props.slot;
  }
  get capacity() {
    return this.props.capacity;
  }
  get staffCount() {
    return this.props.staffCount;
  }
  get status() {
    return this.props.status;
  }
  get enrollments(): readonly Enrollment[] {
    return this.props.enrollments;
  }
  get version() {
    return this.props.version;
  }
  get remainingPlaces() {
    return this.props.capacity - this.props.enrollments.length;
  }

  enroll(params: {
    child: Child;
    childSchedule: readonly TimeSlot[];
    enrolledBy: string;
    now: Date;
  }): Result<Enrollment, EnrollmentRefusal> {
    const { child, childSchedule, enrolledBy, now } = params;

    if (this.props.status === 'closed') return fail('ACTIVITY_CLOSED');
    if (this.props.enrollments.some((e) => e.childId === child.id)) return fail('ALREADY_ENROLLED');
    if (this.remainingPlaces <= 0) return fail('ACTIVITY_FULL');
    if (childSchedule.some((slot) => slot.overlaps(this.props.slot))) return fail('SCHEDULE_CONFLICT');

    const age = ageAt(child, this.props.slot.start);
    const ages = [...this.props.enrollments.map((e) => e.age), age];
    if (requiredStaff(ages) > this.props.staffCount) return fail('SUPERVISION_RATIO_EXCEEDED');

    const enrollment: Enrollment = { childId: child.id, age, enrolledBy, enrolledAt: now };
    this.props.enrollments.push(enrollment);
    this.props.version += 1;
    return ok(enrollment);
  }

  unenroll(childId: string): Result<Enrollment, UnenrollmentRefusal> {
    if (this.props.status === 'closed') return fail('ACTIVITY_CLOSED');
    const index = this.props.enrollments.findIndex((e) => e.childId === childId);
    if (index === -1) return fail('NOT_ENROLLED');

    const [removed] = this.props.enrollments.splice(index, 1);
    this.props.version += 1;
    return ok(removed!);
  }

  close(): void {
    this.props.status = 'closed';
    this.props.version += 1;
  }
}
