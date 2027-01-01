import type { CareRecord, FollowUp } from '../../domain/infirmary/care-record.js';
import type { InfirmaryInfo } from '../../domain/infirmary/infirmary-info.js';

export interface InfirmaryRepository {
  save(record: CareRecord): Promise<void>;
  addFollowUp(recordId: string, followUp: FollowUp): Promise<void>;
  findById(id: string): Promise<CareRecord | null>;
  listAll(): Promise<CareRecord[]>;
  listForStaff(userId: string, since: Date): Promise<CareRecord[]>;
  findInfo(): Promise<InfirmaryInfo | null>;
  saveInfo(info: InfirmaryInfo): Promise<void>;
}
