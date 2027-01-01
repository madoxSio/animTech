import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import type { PasswordHasher } from '../../application/ports/password-hasher.js';
import { type Child, ageAt } from '../../domain/child/child.js';
import {
  TEST_PASSWORDS,
  activities,
  careRecords,
  childRecords,
  children,
  infirmaryInfo,
  news,
  plans,
  users,
} from './data.js';

export async function isDatabaseEmpty(pool: pg.Pool): Promise<boolean> {
  const { rows } = await pool.query<{ count: string }>('SELECT count(*) FROM users');
  return rows[0]?.count === '0';
}

export async function loadFixtures(pool: pg.Pool, hasher: PasswordHasher): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'TRUNCATE enrollments, activities, children, users, infirmary_info, applied_datasets RESTART IDENTITY CASCADE',
    );

    const userIds: string[] = [];
    for (const u of users) {
      const hash = await hasher.hash(TEST_PASSWORDS[u.role]);
      const { rows } = await client.query<{ id: string }>(
        'INSERT INTO users (email, display_name, role, password_hash) VALUES ($1, $2, $3, $4) RETURNING id',
        [u.email, u.displayName, u.role, hash],
      );
      userIds.push(rows[0]!.id);
    }
    const enrolledBy = userIds[1]!;

    const childIds = new Map<string, Child>();
    for (const c of children) {
      const { rows } = await client.query<{ id: string }>(
        'INSERT INTO children (first_name, last_name, birth_date) VALUES ($1, $2, $3) RETURNING id',
        [c.firstName, c.lastName, c.birthDate],
      );
      childIds.set(c.firstName, { ...c, id: rows[0]!.id, birthDate: new Date(c.birthDate) });
    }

    for (const [firstName, record] of Object.entries(childRecords)) {
      await client.query(
        'INSERT INTO child_records (child_id, data, updated_by, updated_at) VALUES ($1, $2, $3, now())',
        [childIds.get(firstName)!.id, JSON.stringify(record), userIds[0]],
      );
    }

    for (const a of activities()) {
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO activities (title, starts_at, ends_at, capacity, staff_count, status)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [a.title, a.startsAt, a.endsAt, a.capacity, a.staffCount, a.status],
      );
      for (const name of a.enrolled) {
        const child = childIds.get(name)!;
        const age = ageAt(child, a.startsAt);
        await client.query(
          `INSERT INTO enrollments (activity_id, child_id, age, enrolled_by, enrolled_at)
           VALUES ($1, $2, $3, $4, now())`,
          [rows[0]!.id, child.id, age, enrolledBy],
        );
      }
    }

    for (const n of news()) {
      await client.query(
        'INSERT INTO news (id, title, body, author_id, published_at) VALUES ($1, $2, $3, $4, $5)',
        [randomUUID(), n.title, n.body, userIds[0], n.publishedAt],
      );
    }

    for (const p of plans()) {
      const planId = randomUUID();
      await client.query(
        `INSERT INTO activity_plans (id, author_id, week_start, status, submitted_at, reviewed_by, reviewed_at, version)
         VALUES ($1, $2, $3, $4, now(), $5, $6, 1)`,
        [
          planId,
          userIds[users.findIndex((u) => u.displayName === p.author)],
          p.weekStart,
          p.status,
          p.status === 'approved' ? userIds[0] : null,
          p.status === 'approved' ? new Date() : null,
        ],
      );
      for (const i of p.items) {
        await client.query(
          `INSERT INTO activity_plan_items (id, plan_id, day, start_time, end_time, title, location, age_group, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [randomUUID(), planId, i.day, i.startTime, i.endTime, i.title, i.location, i.ageGroup, i.notes],
        );
      }
    }

    await client.query(
      `INSERT INTO infirmary_info (structure_name, manager, deputy, care_team, kit_location)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        infirmaryInfo.structureName,
        infirmaryInfo.manager,
        infirmaryInfo.deputy,
        infirmaryInfo.careTeam,
        infirmaryInfo.kitLocation,
      ],
    );
    const staffId = (name: string) => userIds[users.findIndex((u) => u.displayName === name)];
    for (const c of careRecords()) {
      const recordId = randomUUID();
      await client.query(
        `INSERT INTO care_records (id, child_id, occurred_at, recorded_at, recorded_by, circumstances, care, alert)
         VALUES ($1, $2, $3, $3, $4, $5, $6, $7)`,
        [
          recordId,
          childIds.get(c.child)!.id,
          c.occurredAt,
          staffId(c.author),
          c.circumstances,
          c.care,
          c.alert,
        ],
      );
      for (const f of c.followUps) {
        await client.query(
          `INSERT INTO care_follow_ups (id, record_id, kind, text, author_id, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [randomUUID(), recordId, f.kind, f.text, staffId(f.author), c.occurredAt],
        );
      }
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
