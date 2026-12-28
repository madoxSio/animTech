import type { EnrollChild } from '../../application/use-cases/enroll-child.js';
import type { ReportRoomActivity } from '../../application/use-cases/report-room-activity.js';
import type { UnenrollChild } from '../../application/use-cases/unenroll-child.js';
import { isUuid } from '../validation.js';
import type { Guard } from './guard.js';
import { toEnrollmentChange } from './presenters.js';
import type { AppSocket } from './socket-server.js';

export interface EnrollmentDeps {
  enrollChild: EnrollChild;
  unenrollChild: UnenrollChild;
  reportRoomActivity: ReportRoomActivity;
}

export function registerEnrollmentHandlers(socket: AppSocket, guard: Guard, deps: EnrollmentDeps): void {
  const { user } = socket.data;

  socket.on('enrollment:add', ({ activityId, childId }, ack) =>
    guard(async () => {
      if (!isUuid(activityId) || !isUuid(childId)) return ack({ ok: false, error: 'INVALID_PAYLOAD' });
      if (!socket.rooms.has(activityId)) return ack({ ok: false, error: 'NOT_IN_ROOM' });

      const result = await deps.enrollChild.execute(user, activityId, childId);
      if (!result.ok) return ack({ ok: false, error: result.error });

      const payload = toEnrollmentChange(result.value, 'enrolled', user);
      ack({ ok: true, data: payload });
      socket.to(activityId).emit('enrollment:changed', payload);
      await deps.reportRoomActivity.execute({
        kind: 'enrollment',
        activityId,
        actor: user,
        change: 'enrolled',
        childId,
      });
    }, ack),
  );

  socket.on('enrollment:remove', ({ activityId, childId }, ack) =>
    guard(async () => {
      if (!isUuid(activityId) || !isUuid(childId)) return ack({ ok: false, error: 'INVALID_PAYLOAD' });
      if (!socket.rooms.has(activityId)) return ack({ ok: false, error: 'NOT_IN_ROOM' });

      const result = await deps.unenrollChild.execute(user, activityId, childId);
      if (!result.ok) return ack({ ok: false, error: result.error });

      const payload = toEnrollmentChange(result.value, 'unenrolled', user);
      ack({ ok: true, data: payload });
      socket.to(activityId).emit('enrollment:changed', payload);
      await deps.reportRoomActivity.execute({
        kind: 'enrollment',
        activityId,
        actor: user,
        change: 'unenrolled',
        childId,
      });
    }, ack),
  );
}
