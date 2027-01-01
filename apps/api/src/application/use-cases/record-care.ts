import {
  type CareInput,
  type CareRecord,
  type CareRefusal,
  type FollowUp,
  type FollowUpKind,
  createCareRecord,
  isUrgent,
} from '../../domain/infirmary/care-record.js';
import { createNotification } from '../../domain/notification/notification.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ChildRepository } from '../ports/child-repository.js';
import type { Clock } from '../ports/clock.js';
import type { EventBus } from '../ports/event-bus.js';
import type { IdGenerator } from '../ports/id-generator.js';
import type { InfirmaryRepository } from '../ports/infirmary-repository.js';
import type { NotificationRepository } from '../ports/notification-repository.js';
import type { UserRepository } from '../ports/user-repository.js';

export type RecordCareError = CareRefusal | 'CHILD_NOT_FOUND';

export interface RecordCareInput extends CareInput {
  familyInformed: boolean;
  samuCalled: boolean;
  firefightersCame: boolean;
}

export class RecordCare {
  constructor(
    private readonly infirmary: InfirmaryRepository,
    private readonly children: ChildRepository,
    private readonly users: UserRepository,
    private readonly notifications: NotificationRepository,
    private readonly bus: EventBus,
    private readonly newId: IdGenerator,
    private readonly now: Clock,
  ) {}

  async execute(author: User, input: RecordCareInput): Promise<Result<CareRecord, RecordCareError>> {
    const now = this.now();
    if (!(await this.children.findById(input.childId))) return fail('CHILD_NOT_FOUND');

    const created = createCareRecord({ ...input, id: this.newId(), recordedBy: author.id, recordedAt: now });
    if (!created.ok) return created;

    const called = (kind: FollowUpKind): FollowUp => ({
      id: this.newId(),
      kind,
      text: '',
      authorId: author.id,
      createdAt: now,
    });
    const record: CareRecord = {
      ...created.value,
      followUps: [
        ...(input.samuCalled ? [called('samu_called')] : []),
        ...(input.firefightersCame ? [called('firefighters_came')] : []),
        ...(input.familyInformed ? [called('family_informed')] : []),
      ],
    };
    await this.infirmary.save(record);
    await this.notifyDirection(author, record);
    await this.bus.publish({ type: 'infirmary.changed' });
    return ok(record);
  }

  private async notifyDirection(author: User, record: CareRecord): Promise<void> {
    const recipients = (await this.users.listAll()).filter(
      (u) => u.role === 'direction' && u.id !== author.id,
    );
    const text = isUrgent(record)
      ? `Urgent, infirmerie : signe d’alerte relevé par ${author.displayName}`
      : `Infirmerie : nouveau passage noté par ${author.displayName}`;
    const notifications = recipients.map((user) =>
      createNotification({
        id: this.newId(),
        userId: user.id,
        kind: 'infirmary',
        text,
        link: '/infirmary',
        createdAt: record.recordedAt,
      }),
    );
    await this.notifications.saveMany(notifications);
    await Promise.all(
      notifications.map((notification) => this.bus.publish({ type: 'notification.created', notification })),
    );
  }
}
