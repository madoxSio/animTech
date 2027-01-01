import {
  type CareRecord,
  type FollowUpKind,
  type FollowUpRefusal,
  canView,
  createFollowUp,
} from '../../domain/infirmary/care-record.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { Clock } from '../ports/clock.js';
import type { EventBus } from '../ports/event-bus.js';
import type { IdGenerator } from '../ports/id-generator.js';
import type { InfirmaryRepository } from '../ports/infirmary-repository.js';

export type AddFollowUpError = FollowUpRefusal | 'RECORD_NOT_FOUND';

export class AddFollowUp {
  constructor(
    private readonly infirmary: InfirmaryRepository,
    private readonly bus: EventBus,
    private readonly newId: IdGenerator,
    private readonly now: Clock,
  ) {}

  async execute(
    author: User,
    recordId: string,
    input: { kind: FollowUpKind; text: string },
  ): Promise<Result<CareRecord, AddFollowUpError>> {
    const now = this.now();
    const record = await this.infirmary.findById(recordId);
    if (!record || !canView(author, record, now)) return fail('RECORD_NOT_FOUND');

    const followUp = createFollowUp({ ...input, id: this.newId(), authorId: author.id, createdAt: now });
    if (!followUp.ok) return followUp;

    await this.infirmary.addFollowUp(recordId, followUp.value);
    await this.bus.publish({ type: 'infirmary.changed' });
    return ok({ ...record, followUps: [...record.followUps, followUp.value] });
  }
}
