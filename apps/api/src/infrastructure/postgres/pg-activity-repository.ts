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
    enrollments: r.enrollments.map((e): Enrollment => ({
      childId: e.child_id,
      age: e.age,
      enrolledBy: e.enrolled_by,
      enrolledAt: new Date(e.enrolled_at),
    })),
  });

export class PgActivityRepository implements ActivityRepository {
  constructor(private readonly pool: pg.Pool) {}

  async findById(id: string): Promise<Activity | null> {
    const { rows } = await this.pool.query<ActivityRow>(
      `${SELECT_ACTIVITIES} WHERE a.id = $1 GROUP BY a.id`,
      [id],
    );
    return rows[0] ? toActivity(rows[0]) : null;
  }

  async list(): Promise<Activity[]> {
    const { rows } = await this.pool.query<ActivityRow>(
      `${SELECT_ACTIVITIES} GROUP BY a.id ORDER BY a.starts_at`,
    );
    return rows.map(toActivity);
  }

  async scheduleOfChild(childId: string): Promise<TimeSlot[]> {
    const { rows } = await this.pool.query<{ starts_at: Date; ends_at: Date }>(
      `SELECT a.starts_at, a.ends_at FROM activities a
       JOIN enrollments e ON e.activity_id = a.id WHERE e.child_id = $1`,
      [childId],
    );
    return rows.map((r) => TimeSlot.create(r.starts_at, r.ends_at));
  }

  async save(activity: Activity): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO activities (id, title, starts_at, ends_at, capacity, staff_count, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET title = $2, starts_at = $3, ends_at = $4,
           capacity = $5, staff_count = $6, status = $7`,
        [
          activity.id,
          activity.title,
          activity.slot.start,
          activity.slot.end,
          activity.capacity,
          activity.staffCount,
          activity.status,
        ],
      );
      for (const e of activity.enrollments) {
        await client.query(
          `INSERT INTO enrollments (activity_id, child_id, age, enrolled_by, enrolled_at)
           VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
          [activity.id, e.childId, e.age, e.enrolledBy, e.enrolledAt],
        );
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
