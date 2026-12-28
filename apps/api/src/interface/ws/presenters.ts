import type { ActivityRoster, ChatMessage, EnrollmentChange, RoomMember } from '@animtech/shared';
import type { Activity, Enrollment } from '../../domain/activity/activity.js';
import type { Message } from '../../domain/chat/message.js';
import type { User } from '../../domain/user/user.js';

export const toRoomMember = (u: User): RoomMember => ({ id: u.id, displayName: u.displayName });

export function toChatMessage(m: Message, author: Pick<User, 'id' | 'displayName'> | undefined): ChatMessage {
  return {
    id: m.id,
    roomId: m.roomId,
    author: { id: m.authorId, displayName: author?.displayName ?? 'Ancien membre' },
    content: m.content,
    sentAt: m.sentAt.toISOString(),
    image: m.image ? { url: `/api/messages/${m.id}/image`, mime: m.image.mime } : null,
  };
}

export const toRoster = (a: Activity): ActivityRoster => ({
  activityId: a.id,
  version: a.version,
  capacity: a.capacity,
  remainingPlaces: a.remainingPlaces,
  staffCount: a.staffCount,
  status: a.status,
  enrolled: a.enrollments.map((e) => ({
    childId: e.childId,
    age: e.age,
    enrolledAt: e.enrolledAt.toISOString(),
  })),
});

export const toEnrollmentChange = (
  change: { activity: Activity; enrollment: Enrollment },
  type: 'enrolled' | 'unenrolled',
  by: User,
): EnrollmentChange => ({
  roster: toRoster(change.activity),
  change: { type, childId: change.enrollment.childId, by: toRoomMember(by) },
});
