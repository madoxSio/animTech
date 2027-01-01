import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import type { PasswordHasher } from '../../application/ports/password-hasher.js';
import { Activity } from '../../domain/activity/activity.js';
import { createMessage } from '../../domain/chat/message.js';
import { createDocument } from '../../domain/child/child-document.js';
import { registerChild } from '../../domain/child/child-record.js';
import { type Child, ageAt } from '../../domain/child/child.js';
import { createDirectMessage } from '../../domain/direct/direct-message.js';
import { createCareRecord, createFollowUp } from '../../domain/infirmary/care-record.js';
import { createNews } from '../../domain/news/news.js';
import { type NotificationKind, createNotification } from '../../domain/notification/notification.js';
import { weekLabel } from '../../domain/planning/week.js';
import { TimeSlot } from '../../domain/shared/time-slot.js';
import type { User } from '../../domain/user/user.js';
import { demoActivities } from './activities.js';
import { buildPlan, unwrap } from './build-plans.js';
import { demoNews, directMessages } from './exchanges.js';
import { careRecords, infirmaryInfo } from './infirmary.js';
import { specimen } from './pdf.js';
import { DIRECTION, extraStaff, files, newChildren } from './people.js';
import { plannings } from './plannings.js';
import { Timeline } from './timeline.js';

export const DEMO_DATASET = 'demo-2027-01';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

/** Ajoute les données de démo une seule fois, sans modifier ni supprimer ce qui existe. */
export async function loadDemoData(pool: pg.Pool, hasher: PasswordHasher, now: Date): Promise<boolean> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const claimed = await client.query(
      'INSERT INTO applied_datasets (name) VALUES ($1) ON CONFLICT DO NOTHING',
      [DEMO_DATASET],
    );
    if (claimed.rowCount === 1) await new DemoLoader(client, new Timeline(now)).run(hasher);
    await client.query('COMMIT');
    return claimed.rowCount === 1;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

class DemoLoader {
  private staff = new Map<string, User>();
  private children = new Map<string, Child>();

  constructor(
    private readonly db: pg.PoolClient,
    private readonly t: Timeline,
  ) {}

  async run(hasher: PasswordHasher): Promise<void> {
    await this.loadStaff(hasher);
    await this.loadChildren();
    await this.loadFiles();
    await this.loadActivities();
    await this.loadPlans();
    await this.loadInfirmary();
    await this.loadNews();
    await this.loadDirectMessages();
  }

  private user(name: string): User {
    const user = this.staff.get(name);
    if (!user) throw new Error(`Compte introuvable : ${name}`);
    return user;
  }

  private insert(table: string, row: Record<string, unknown>, onConflict = ''): Promise<pg.QueryResult> {
    const columns = Object.keys(row);
    const values = columns.map((_, i) => `$${i + 1}`);
    return this.db.query(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${values.join(', ')}) ${onConflict}`,
      Object.values(row),
    );
  }

  private async notify(
    to: string,
    input: { kind: NotificationKind; text: string; link: string; createdAt: Date },
    unread: boolean,
  ): Promise<void> {
    const n = createNotification({ ...input, id: randomUUID(), userId: this.user(to).id });
    await this.insert('notifications', {
      id: n.id,
      user_id: n.userId,
      kind: n.kind,
      text: n.text,
      link: n.link,
      created_at: n.createdAt,
      read_at: unread ? null : new Date(Math.min(n.createdAt.getTime() + 30 * MINUTE, this.t.now.getTime())),
    });
  }

  private async loadStaff(hasher: PasswordHasher): Promise<void> {
    for (const { email, displayName } of extraStaff) {
      await this.insert(
        'users',
        {
          email,
          display_name: displayName,
          role: 'animateur',
          password_hash: await hasher.hash(randomUUID()),
        },
        'ON CONFLICT (email) DO NOTHING',
      );
    }
    const { rows } = await this.db.query<User>(
      `SELECT id, email, display_name AS "displayName", role FROM users WHERE email LIKE '%@animtech.test'`,
    );
    this.staff = new Map(rows.map((u) => [u.displayName, u]));
  }

  private async loadChildren(): Promise<void> {
    for (const [firstName, lastName, , , age, extraDays] of newChildren) {
      const birthDate = new Date(this.t.now.getTime() - (age * 365.25 + extraDays) * DAY);
      await this.db.query(
        `INSERT INTO children (first_name, last_name, birth_date) SELECT $1::text, $2::text, $3::date
         WHERE NOT EXISTS (SELECT 1 FROM children WHERE first_name = $1 AND last_name = $2)`,
        [firstName, lastName, birthDate.toISOString().slice(0, 10)],
      );
    }
    const known = new Set(
      [...files, ...newChildren.map(([firstName, lastName]) => ({ firstName, lastName }))].map(
        (f) => `${f.firstName} ${f.lastName}`,
      ),
    );
    const { rows } = await this.db.query<Omit<Child, 'birthDate'> & { birthDate: string }>(
      `SELECT id, first_name AS "firstName", last_name AS "lastName", birth_date::text AS "birthDate"
       FROM children ORDER BY md5(first_name || last_name)`,
    );
    for (const row of rows) {
      if (known.has(`${row.firstName} ${row.lastName}`) && !this.children.has(row.firstName))
        this.children.set(row.firstName, { ...row, birthDate: new Date(`${row.birthDate}T00:00:00Z`) });
    }
  }

  private async loadFiles(): Promise<void> {
    const director = this.user(DIRECTION);
    for (const file of files) {
      const child = this.children.get(file.firstName);
      if (!child) continue;
      const { record } = unwrap(registerChild(child, file.record(child.birthDate, this.t.now), this.t.now));
      const updatedAt = this.t.daysAgo(20, '10:00');
      const added = await this.insert(
        'child_records',
        { child_id: child.id, data: JSON.stringify(record), updated_by: director.id, updated_at: updatedAt },
        'ON CONFLICT (child_id) DO NOTHING',
      );
      if (added.rowCount === 0) continue;
      for (const kind of file.documents) {
        const { fileName, bytes } = specimen(kind, `${child.firstName} ${child.lastName}`);
        const d = unwrap(
          createDocument(
            {
              id: randomUUID(),
              childId: child.id,
              kind,
              fileName,
              uploadedBy: director.id,
              uploadedAt: updatedAt,
            },
            bytes,
          ),
        );
        await this.insert('child_documents', {
          id: d.id,
          child_id: d.childId,
          kind: d.kind,
          file_name: d.fileName,
          mime: d.mime,
          size: d.size,
          data: bytes,
          uploaded_by: d.uploadedBy,
          uploaded_at: d.uploadedAt,
        });
      }
    }
  }

  private async loadActivities(): Promise<void> {
    const { rows } = await this.db.query<{ child_id: string; starts_at: Date; ends_at: Date }>(
      'SELECT e.child_id, a.starts_at, a.ends_at FROM enrollments e JOIN activities a ON a.id = e.activity_id',
    );
    const schedules = new Map<string, TimeSlot[]>();
    const book = (childId: string, slot: TimeSlot) =>
      schedules.set(childId, [...(schedules.get(childId) ?? []), slot]);
    for (const r of rows) book(r.child_id, TimeSlot.create(r.starts_at, r.ends_at));

    for (const [index, demo] of demoActivities(this.t).entries()) {
      const slot = TimeSlot.create(demo.startsAt, demo.endsAt);
      const author = this.user(demo.author);
      const activity = Activity.restore({
        id: randomUUID(),
        title: demo.title,
        slot,
        capacity: demo.capacity,
        staffCount: demo.staffCount,
        status: 'open',
        enrollments: [],
        version: 0,
      });

      const eligible = [...this.children.values()].filter((c) => {
        const age = ageAt(c, slot.start);
        return age >= demo.ages[0] && age <= demo.ages[1];
      });
      const shift = (index * 5) % Math.max(eligible.length, 1);
      for (const child of [...eligible.slice(shift), ...eligible.slice(0, shift)]) {
        if (activity.enrollments.length >= demo.target) break;
        const enrolled = activity.enroll({
          child,
          childSchedule: schedules.get(child.id) ?? [],
          enrolledBy: author.id,
          now: this.t.hoursAgo(20 + index),
        });
        if (enrolled.ok) book(child.id, slot);
      }
      if (demo.closed) activity.close();

      await this.insert('activities', {
        id: activity.id,
        title: activity.title,
        starts_at: slot.start,
        ends_at: slot.end,
        capacity: activity.capacity,
        staff_count: activity.staffCount,
        status: activity.status,
        version: activity.version,
      });
      for (const e of activity.enrollments) {
        await this.insert('enrollments', {
          activity_id: activity.id,
          child_id: e.childId,
          age: e.age,
          enrolled_by: e.enrolledBy,
          enrolled_at: e.enrolledAt,
        });
      }
      await this.loadRoom(activity, demo.messages, index);
    }
  }

  private async loadRoom(
    activity: Activity,
    messages: readonly (readonly [string, string])[],
    index: number,
  ): Promise<void> {
    const people = new Set(messages.map(([author]) => author));
    for (const name of people) {
      await this.insert('room_followers', { activity_id: activity.id, user_id: this.user(name).id });
    }
    for (const [i, [author, text]] of messages.entries()) {
      const m = unwrap(
        createMessage({
          id: randomUUID(),
          roomId: activity.id,
          authorId: this.user(author).id,
          content: text,
          sentAt: this.t.hoursAgo(18 + index - i * 0.2),
        }),
      );
      await this.insert('messages', {
        id: m.id,
        room_id: m.roomId,
        author_id: m.authorId,
        content: m.content,
        sent_at: m.sentAt,
      });
      if (i < messages.length - 1) continue;
      for (const name of people) {
        if (name === author) continue;
        const notice = {
          kind: 'message' as const,
          text: `${author} dans ${activity.title} : ${m.content}`,
          link: `/activities/${activity.id}`,
          createdAt: m.sentAt,
        };
        await this.notify(name, notice, index < 2);
      }
    }
  }

  private async loadPlans(): Promise<void> {
    const director = this.user(DIRECTION);
    for (const demo of plannings(this.t)) {
      const author = this.user(demo.author);
      const plan = buildPlan(demo, author, director, randomUUID);
      const added = await this.insert(
        'activity_plans',
        {
          id: plan.id,
          author_id: plan.authorId,
          week_start: plan.weekStart,
          status: plan.status,
          review_comment: plan.reviewComment,
          reviewed_by: plan.reviewedBy,
          submitted_at: plan.submittedAt,
          reviewed_at: plan.reviewedAt,
          version: plan.version,
        },
        'ON CONFLICT (author_id, week_start) DO NOTHING',
      );
      if (added.rowCount === 0) continue;
      for (const i of plan.items) {
        await this.insert('activity_plan_items', {
          id: i.id,
          plan_id: plan.id,
          day: i.day,
          start_time: i.startTime,
          end_time: i.endTime,
          title: i.title,
          location: i.location,
          age_group: i.ageGroup,
          notes: i.notes,
        });
      }

      const week = weekLabel(plan.weekStart);
      if (demo.sentAt) {
        const text = `${author.displayName} a envoyé son planning à valider (${week})`;
        const notice = { kind: 'planning' as const, text, link: '/planning/review', createdAt: demo.sentAt };
        await this.notify(DIRECTION, notice, plan.status === 'submitted');
      }
      if (demo.review) {
        const { at, comment } = demo.review;
        const text = comment
          ? `${director.displayName} demande des modifications : ${comment}`
          : `${director.displayName} a validé ton planning (${week})`;
        const link = `/planning/mine?week=${plan.weekStart}`;
        const recent = this.t.now.getTime() - at.getTime() < 4 * DAY;
        await this.notify(demo.author, { kind: 'planning', text, link, createdAt: at }, recent);
      }
    }
  }

  private async loadInfirmary(): Promise<void> {
    await this.insert(
      'infirmary_info',
      {
        structure_name: infirmaryInfo.structureName,
        manager: infirmaryInfo.manager,
        deputy: infirmaryInfo.deputy,
        care_team: infirmaryInfo.careTeam,
        kit_location: infirmaryInfo.kitLocation,
      },
      'ON CONFLICT (only_row) DO NOTHING',
    );

    for (const demo of careRecords(this.t)) {
      const child = this.children.get(demo.child);
      if (!child) continue;
      const recordedAt = new Date(demo.occurredAt.getTime() + 5 * MINUTE);
      const r = unwrap(
        createCareRecord({
          id: randomUUID(),
          childId: child.id,
          recordedBy: this.user(demo.author).id,
          occurredAt: demo.occurredAt,
          recordedAt,
          circumstances: demo.circumstances,
          care: demo.care,
          medication: demo.medication ? { name: demo.medication, paiAndPrescription: true } : null,
          alert: demo.alert ?? false,
        }),
      );
      await this.insert('care_records', {
        id: r.id,
        child_id: r.childId,
        occurred_at: r.occurredAt,
        recorded_at: r.recordedAt,
        recorded_by: r.recordedBy,
        circumstances: r.circumstances,
        care: r.care,
        medication: r.medication,
        alert: r.alert,
      });
      for (const { kind, text, author, minutesAfter } of demo.followUps ?? []) {
        const f = unwrap(
          createFollowUp({
            id: randomUUID(),
            kind,
            text,
            authorId: this.user(author).id,
            createdAt: new Date(recordedAt.getTime() + minutesAfter * MINUTE),
          }),
        );
        await this.insert('care_follow_ups', {
          id: f.id,
          record_id: r.id,
          kind: f.kind,
          text: f.text,
          author_id: f.authorId,
          created_at: f.createdAt,
        });
      }

      const text = r.alert
        ? `Urgent, infirmerie : signe d’alerte relevé par ${demo.author}`
        : `Infirmerie : nouveau passage noté par ${demo.author}`;
      const notice = { kind: 'infirmary' as const, text, link: '/infirmary', createdAt: recordedAt };
      await this.notify(DIRECTION, notice, recordedAt > this.t.hoursAgo(5));
    }
  }

  private async loadNews(): Promise<void> {
    const director = this.user(DIRECTION);
    for (const item of demoNews(this.t)) {
      const n = unwrap(createNews({ ...item, id: randomUUID(), authorId: director.id }));
      await this.insert('news', {
        id: n.id,
        title: n.title,
        body: n.body,
        author_id: n.authorId,
        published_at: n.publishedAt,
      });
      for (const user of this.staff.values()) {
        if (user.id === director.id) continue;
        const text = `Nouvelle annonce : ${n.title}`;
        const notice = { kind: 'news' as const, text, link: '/news', createdAt: n.publishedAt };
        await this.notify(user.displayName, notice, n.publishedAt > this.t.hoursAgo(24));
      }
    }
  }

  private async loadDirectMessages(): Promise<void> {
    for (const { from, to, text, sentAt, unread } of directMessages(this.t)) {
      const m = unwrap(
        createDirectMessage({
          id: randomUUID(),
          fromId: this.user(from).id,
          toId: this.user(to).id,
          content: text,
          sentAt,
        }),
      );
      await this.insert('direct_messages', {
        id: m.id,
        from_id: m.fromId,
        to_id: m.toId,
        content: m.content,
        sent_at: m.sentAt,
        read_at: unread ? null : new Date(Math.min(sentAt.getTime() + 5 * MINUTE, this.t.now.getTime())),
      });
    }
  }
}
