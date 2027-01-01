import type pg from 'pg';
import type { ActivityPlanRepository, PlanFilter } from '../../application/ports/activity-plan-repository.js';
import { ActivityPlan, type PlanItem, type PlanStatus } from '../../domain/planning/activity-plan.js';

interface PlanRow {
  id: string;
  author_id: string;
  week_start: string;
  status: PlanStatus;
  review_comment: string | null;
  reviewed_by: string | null;
  submitted_at: Date | null;
  reviewed_at: Date | null;
  version: number;
  items: PlanItem[];
}

const SELECT_PLANS = `
  SELECT p.id, p.author_id, to_char(p.week_start, 'YYYY-MM-DD') AS week_start, p.status, p.review_comment,
         p.reviewed_by, p.submitted_at, p.reviewed_at, p.version,
         COALESCE(
           json_agg(
             json_build_object(
               'id', i.id,
               'day', to_char(i.day, 'YYYY-MM-DD'),
               'startTime', to_char(i.start_time, 'HH24:MI'),
               'endTime', to_char(i.end_time, 'HH24:MI'),
               'title', i.title,
               'location', i.location,
               'ageGroup', i.age_group,
               'notes', i.notes
             ) ORDER BY i.day, i.start_time
           ) FILTER (WHERE i.id IS NOT NULL),
           '[]'
         ) AS items
  FROM activity_plans p
  LEFT JOIN activity_plan_items i ON i.plan_id = p.id
`;

const toPlan = (r: PlanRow): ActivityPlan =>
  ActivityPlan.restore({
    id: r.id,
    authorId: r.author_id,
    weekStart: r.week_start,
    status: r.status,
    items: r.items,
    reviewComment: r.review_comment,
    reviewedBy: r.reviewed_by,
    submittedAt: r.submitted_at,
    reviewedAt: r.reviewed_at,
    version: r.version,
  });

export class PgActivityPlanRepository implements ActivityPlanRepository {
  constructor(private readonly pool: pg.Pool) {}

  async findById(id: string): Promise<ActivityPlan | null> {
    const { rows } = await this.pool.query<PlanRow>(`${SELECT_PLANS} WHERE p.id = $1 GROUP BY p.id`, [id]);
    return rows[0] ? toPlan(rows[0]) : null;
  }

  async findByAuthorAndWeek(authorId: string, weekStart: string): Promise<ActivityPlan | null> {
    const { rows } = await this.pool.query<PlanRow>(
      `${SELECT_PLANS} WHERE p.author_id = $1 AND p.week_start = $2 GROUP BY p.id`,
      [authorId, weekStart],
    );
    return rows[0] ? toPlan(rows[0]) : null;
  }

  async list({ statuses, weekStart }: PlanFilter): Promise<ActivityPlan[]> {
    const { rows } = await this.pool.query<PlanRow>(
      `${SELECT_PLANS} WHERE p.status = ANY($1::text[]) AND ($2::date IS NULL OR p.week_start = $2::date)
       GROUP BY p.id ORDER BY p.week_start, p.submitted_at`,
      [statuses, weekStart ?? null],
    );
    return rows.map(toPlan);
  }

  async save(plan: ActivityPlan): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const saved = await client.query(
        `INSERT INTO activity_plans
           (id, author_id, week_start, status, review_comment, reviewed_by, submitted_at, reviewed_at, version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (author_id, week_start) DO UPDATE SET status = $4, review_comment = $5,
           reviewed_by = $6, submitted_at = $7, reviewed_at = $8, version = $9
         WHERE activity_plans.id = $1 AND activity_plans.version = $9 - 1`,
        [
          plan.id,
          plan.authorId,
          plan.weekStart,
          plan.status,
          plan.reviewComment,
          plan.reviewedBy,
          plan.submittedAt,
          plan.reviewedAt,
          plan.version,
        ],
      );
      if (saved.rowCount === 0) {
        await client.query('ROLLBACK');
        return false;
      }
      await client.query('DELETE FROM activity_plan_items WHERE plan_id = $1', [plan.id]);
      await client.query(
        `INSERT INTO activity_plan_items
           (plan_id, id, day, start_time, end_time, title, location, age_group, notes)
         SELECT $1, * FROM unnest($2::uuid[], $3::date[], $4::time[], $5::time[], $6::text[], $7::text[],
                                  $8::text[], $9::text[])`,
        [
          plan.id,
          plan.items.map((i) => i.id),
          plan.items.map((i) => i.day),
          plan.items.map((i) => i.startTime),
          plan.items.map((i) => i.endTime),
          plan.items.map((i) => i.title),
          plan.items.map((i) => i.location),
          plan.items.map((i) => i.ageGroup),
          plan.items.map((i) => i.notes),
        ],
      );
      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
