import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import type { PasswordHasher } from '../../application/ports/password-hasher.js';
import { type Child, ageAt } from '../../domain/child/child.js';
import { TEST_PASSWORDS, activities, childRecords, children, news, users } from './data.js';

export async function isDatabaseEmpty(pool: pg.Pool): Promise<boolean> {
  const { rows } = await pool.query<{ count: string }>('SELECT count(*) FROM users');
  return rows[0]?.count === '0';
}

export async function loadFixtures(pool: pg.Pool, hasher: PasswordHasher): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('TRUNCATE enrollments, activities, children, users RESTART IDENTITY CASCADE');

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

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
