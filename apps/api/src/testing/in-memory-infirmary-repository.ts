import type { InfirmaryRepository } from '../application/ports/infirmary-repository.js';
import type { CareRecord, FollowUp } from '../domain/infirmary/care-record.js';
import type { InfirmaryInfo } from '../domain/infirmary/infirmary-info.js';

export class InMemoryInfirmaryRepository implements InfirmaryRepository {
  records: CareRecord[] = [];
  info: InfirmaryInfo | null = null;

  async save(record: CareRecord) {
    this.records.push(record);
  }

  async addFollowUp(recordId: string, followUp: FollowUp) {
    this.records = this.records.map((r) =>
      r.id === recordId ? { ...r, followUps: [...r.followUps, followUp] } : r,
    );
  }

  async findById(id: string) {
    return this.records.find((r) => r.id === id) ?? null;
  }

  async listAll() {
    return this.records;
  }

  async listForStaff(userId: string, since: Date) {
    return this.records.filter((r) => r.occurredAt > since || r.recordedBy === userId);
  }

  async findInfo() {
    return this.info;
  }

  async saveInfo(info: InfirmaryInfo) {
    this.info = info;
  }
}
