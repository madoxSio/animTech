import type pg from 'pg';
import type { InfirmaryRepository } from '../../application/ports/infirmary-repository.js';
import type { CareRecord, FollowUp, FollowUpKind } from '../../domain/infirmary/care-record.js';
import type { InfirmaryInfo } from '../../domain/infirmary/infirmary-info.js';

interface CareRow {
  id: string;
  child_id: string;
  occurred_at: Date;
  recorded_at: Date;
  recorded_by: string;
  circumstances: string;
  care: string;
  medication: string | null;
  alert: boolean;
}

interface FollowUpRow {
  id: string;
  record_id: string;
  kind: FollowUpKind;
  text: string;
  author_id: string;
  created_at: Date;
}

interface InfoRow {
  structure_name: string;
  manager: string;
  deputy: string;
  care_team: string;
  kit_location: string;
}

const toFollowUp = (r: FollowUpRow): FollowUp => ({
  id: r.id,
  kind: r.kind,
  text: r.text,
  authorId: r.author_id,
  createdAt: r.created_at,
});

const toRecord = (r: CareRow, followUps: FollowUp[]): CareRecord => ({
  id: r.id,
  childId: r.child_id,
  occurredAt: r.occurred_at,
  recordedAt: r.recorded_at,
  recordedBy: r.recorded_by,
  circumstances: r.circumstances,
  care: r.care,
  medication: r.medication,
  alert: r.alert,
  followUps,
});

const INSERT_FOLLOW_UP =
  'INSERT INTO care_follow_ups (id, record_id, kind, text, author_id, created_at) VALUES ($1, $2, $3, $4, $5, $6)';
const followUpValues = (recordId: string, f: FollowUp) => [
  f.id,
  recordId,
  f.kind,
  f.text,
  f.authorId,
  f.createdAt,
];

export class PgInfirmaryRepository implements InfirmaryRepository {
  constructor(private readonly pool: pg.Pool) {}

  async save(r: CareRecord): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO care_records
           (id, child_id, occurred_at, recorded_at, recorded_by, circumstances, care, medication, alert)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          r.id,
          r.childId,
          r.occurredAt,
          r.recordedAt,
          r.recordedBy,
          r.circumstances,
          r.care,
          r.medication,
          r.alert,
        ],
      );
      for (const f of r.followUps) await client.query(INSERT_FOLLOW_UP, followUpValues(r.id, f));
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async addFollowUp(recordId: string, followUp: FollowUp): Promise<void> {
    await this.pool.query(INSERT_FOLLOW_UP, followUpValues(recordId, followUp));
  }

  async findById(id: string): Promise<CareRecord | null> {
    const { rows } = await this.pool.query<CareRow>('SELECT * FROM care_records WHERE id = $1', [id]);
    return (await this.withFollowUps(rows))[0] ?? null;
  }

  async listAll(): Promise<CareRecord[]> {
    const { rows } = await this.pool.query<CareRow>('SELECT * FROM care_records ORDER BY occurred_at DESC');
    return this.withFollowUps(rows);
  }

  async listForStaff(userId: string, since: Date): Promise<CareRecord[]> {
    const { rows } = await this.pool.query<CareRow>(
      `SELECT * FROM care_records WHERE occurred_at > $2 OR recorded_by = $1
       ORDER BY occurred_at DESC`,
      [userId, since],
    );
    return this.withFollowUps(rows);
  }

  async findInfo(): Promise<InfirmaryInfo | null> {
    const { rows } = await this.pool.query<InfoRow>('SELECT * FROM infirmary_info');
    const row = rows[0];
    return row
      ? {
          structureName: row.structure_name,
          manager: row.manager,
          deputy: row.deputy,
          careTeam: row.care_team,
          kitLocation: row.kit_location,
        }
      : null;
  }

  async saveInfo(info: InfirmaryInfo): Promise<void> {
    await this.pool.query(
      `INSERT INTO infirmary_info (structure_name, manager, deputy, care_team, kit_location)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (only_row) DO UPDATE SET
         structure_name = EXCLUDED.structure_name, manager = EXCLUDED.manager, deputy = EXCLUDED.deputy,
         care_team = EXCLUDED.care_team, kit_location = EXCLUDED.kit_location`,
      [info.structureName, info.manager, info.deputy, info.careTeam, info.kitLocation],
    );
  }

  private async withFollowUps(rows: CareRow[]): Promise<CareRecord[]> {
    if (rows.length === 0) return [];
    const { rows: followUps } = await this.pool.query<FollowUpRow>(
      'SELECT * FROM care_follow_ups WHERE record_id = ANY($1::uuid[]) ORDER BY created_at',
      [rows.map((r) => r.id)],
    );
    return rows.map((r) => toRecord(r, followUps.filter((f) => f.record_id === r.id).map(toFollowUp)));
  }
}
