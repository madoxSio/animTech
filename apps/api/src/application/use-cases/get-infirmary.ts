import { type CareRecord, TEAM_VISIBILITY_MS, canView } from '../../domain/infirmary/care-record.js';
import { EMPTY_INFO, type InfirmaryInfo } from '../../domain/infirmary/infirmary-info.js';
import type { User } from '../../domain/user/user.js';
import type { Clock } from '../ports/clock.js';
import type { InfirmaryRepository } from '../ports/infirmary-repository.js';
import type { UserRepository } from '../ports/user-repository.js';

export interface Infirmary {
  info: InfirmaryInfo;
  records: CareRecord[];
  staff: User[];
}

export class GetInfirmary {
  constructor(
    private readonly infirmary: InfirmaryRepository,
    private readonly users: UserRepository,
    private readonly now: Clock,
  ) {}

  async execute(viewer: User): Promise<Infirmary> {
    const now = this.now();
    const [info, records, staff] = await Promise.all([
      this.infirmary.findInfo(),
      viewer.role === 'direction'
        ? this.infirmary.listAll()
        : this.infirmary.listForStaff(viewer.id, new Date(now.getTime() - TEAM_VISIBILITY_MS)),
      this.users.listAll(),
    ]);
    return {
      info: info ?? EMPTY_INFO,
      records: records.filter((record) => canView(viewer, record, now)),
      staff,
    };
  }
}
