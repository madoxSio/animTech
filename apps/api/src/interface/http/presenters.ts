import type { ActivitySummary, AuthUser, ChildOption } from '@animtech/shared';
import type { Activity } from '../../domain/activity/activity.js';
import { type Child, ageAt } from '../../domain/child/child.js';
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
