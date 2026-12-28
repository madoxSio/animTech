import type pg from 'pg';
import type { ActivityRepository } from '../../application/ports/activity-repository.js';
import { Activity, type ActivityStatus, type Enrollment } from '../../domain/activity/activity.js';
import { TimeSlot } from '../../domain/shared/time-slot.js';

interface ActivityRow {
  id: string;
  title: string;
  starts_at: Date;
  ends_at: Date;
  capacity: number;
  staff_count: number;
  status: ActivityStatus;
  version: number;
  enrollments: { child_id: string; age: number; enrolled_by: string; enrolled_at: string }[];
}

const SELECT_ACTIVITIES = `
  SELECT a.*,
         COALESCE(json_agg(e ORDER BY e.enrolled_at) FILTER (WHERE e.child_id IS NOT NULL), '[]') AS enrollments
  FROM activities a
  LEFT JOIN enrollments e ON e.activity_id = a.id
`;

const toActivity = (r: ActivityRow): Activity =>
  Activity.restore({
    id: r.id,
    title: r.title,
    slot: TimeSlot.create(r.starts_at, r.ends_at),
    capacity: r.capacity,
    staffCount: r.staff_count,
    status: r.status,
    version: r.version,
    enrollments: r.enrollments.map((e): Enrollment => ({
      childId: e.child_id,
      age: e.age,
      enrolledBy: e.enrolled_by,
      enrolledAt: new Date(e.enrolled_at),
    })),
  });

type Db = pg.Pool | pg.PoolClient;

export class PgActivityRepository implements ActivityRepository {
  constructor(
    private readonly pool: pg.Pool,
    private readonly tx?: pg.PoolClient,
  ) {}

  private get db(): Db {
    return this.tx ?? this.pool;
  }

  async findById(id: string): Promise<Activity | null> {
    const { rows } = await this.db.query<ActivityRow>(`${SELECT_ACTIVITIES} WHERE a.id = $1 GROUP BY a.id`, [
      id,
    ]);
    return rows[0] ? toActivity(rows[0]) : null;
  }

  async list(): Promise<Activity[]> {
    const { rows } = await this.db.query<ActivityRow>(
      `${SELECT_ACTIVITIES} GROUP BY a.id ORDER BY a.starts_at`,
    );
    return rows.map(toActivity);
  }

  async scheduleOfChild(childId: string): Promise<TimeSlot[]> {
    const { rows } = await this.db.query<{ starts_at: Date; ends_at: Date }>(
      `SELECT a.starts_at, a.ends_at FROM activities a
       JOIN enrollments e ON e.activity_id = a.id WHERE e.child_id = $1`,
      [childId],
    );
    return rows.map((r) => TimeSlot.create(r.starts_at, r.ends_at));
  }

  async save(activity: Activity): Promise<void> {
    await this.transaction(async (client) => {
      await client.query(
        `INSERT INTO activities (id, title, starts_at, ends_at, capacity, staff_count, status, version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET title = $2, starts_at = $3, ends_at = $4,
           capacity = $5, staff_count = $6, status = $7, version = $8`,
        [
          activity.id,
          activity.title,
          activity.slot.start,
          activity.slot.end,
          activity.capacity,
          activity.staffCount,
          activity.status,
          activity.version,
        ],
      );
      await client.query(
        'DELETE FROM enrollments WHERE activity_id = $1 AND NOT (child_id = ANY($2::uuid[]))',
        [activity.id, activity.enrollments.map((e) => e.childId)],
      );
      for (const e of activity.enrollments) {
        await client.query(
          `INSERT INTO enrollments (activity_id, child_id, age, enrolled_by, enrolled_at)
           VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
          [activity.id, e.childId, e.age, e.enrolledBy, e.enrolledAt],
        );
      }
    });
  }

  async withLock<T>(keys: readonly string[], work: (repo: ActivityRepository) => Promise<T>): Promise<T> {
    return this.transaction(async (client) => {
      for (const key of [...keys].sort()) {
        await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [key]);
      }
      return work(new PgActivityRepository(this.pool, client));
    });
  }

  private async transaction<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
    if (this.tx) return work(this.tx);

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
