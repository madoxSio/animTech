import { type InfirmaryInfo, createInfirmaryInfo } from '../../domain/infirmary/infirmary-info.js';
import { type Result, fail } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { EventBus } from '../ports/event-bus.js';
import type { InfirmaryRepository } from '../ports/infirmary-repository.js';

export class UpdateInfirmaryInfo {
  constructor(
    private readonly infirmary: InfirmaryRepository,
    private readonly bus: EventBus,
  ) {}

  async execute(
    user: User,
    input: InfirmaryInfo,
  ): Promise<Result<InfirmaryInfo, 'FORBIDDEN' | 'TEXT_TOO_LONG'>> {
    if (user.role !== 'direction') return fail('FORBIDDEN');
    const info = createInfirmaryInfo(input);
    if (!info.ok) return info;
    await this.infirmary.saveInfo(info.value);
    await this.bus.publish({ type: 'infirmary.changed' });
    return info;
  }
}
