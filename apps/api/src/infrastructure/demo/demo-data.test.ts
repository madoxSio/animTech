import { describe, expect, it } from 'vitest';
import { registerChild } from '../../domain/child/child-record.js';
import { createDocument } from '../../domain/child/child-document.js';
import { createCareRecord } from '../../domain/infirmary/care-record.js';
import { parisDay } from '../../domain/planning/week.js';
import type { User } from '../../domain/user/user.js';
import { demoActivities } from './activities.js';
import { buildPlan } from './build-plans.js';
import { demoNews, directMessages } from './exchanges.js';
import { careRecords } from './infirmary.js';
import { specimen } from './pdf.js';
import { DIRECTION, extraStaff, files, newChildren } from './people.js';
import { plannings } from './plannings.js';
import { Timeline, parisTime } from './timeline.js';

const team = new Set(['Léa', 'Karim', 'Inès', DIRECTION, ...extraStaff.map((s) => s.displayName)]);
const user = (displayName: string): User => ({
  id: displayName,
  email: `${displayName}@animtech.test`,
  displayName,
  role: displayName === DIRECTION ? 'direction' : 'animateur',
});

describe('parisTime', () => {
  it('suit l’heure d’hiver et l’heure d’été', () => {
    expect(parisTime('2027-01-04', '10:00').toISOString()).toBe('2027-01-04T09:00:00.000Z');
    expect(parisTime('2027-07-05', '10:00').toISOString()).toBe('2027-07-05T08:00:00.000Z');
  });
});

describe.each(['2027-01-01T20:00:00Z', '2027-01-04T05:00:00Z', '2027-03-28T12:00:00Z'])(
  'données de démo chargées le %s',
  (date) => {
    const now = new Date(date);
    const t = new Timeline(now);

    it('les plannings respectent le domaine, sans double réservation de salle', () => {
      let id = 0;
      const plans = plannings(t).map((p) =>
        buildPlan(p, user(p.author), user(DIRECTION), () => String((id += 1))),
      );
      const count = (status: string) => plans.filter((p) => p.status === status).length;
      expect(count('submitted')).toBeGreaterThanOrEqual(5);
      expect(count('changes_requested')).toBeGreaterThanOrEqual(3);
      expect(count('draft')).toBeGreaterThanOrEqual(3);
      expect(plans.every((p) => p.items.length >= 12)).toBe(true);

      const bookings = plans.flatMap((p) => p.items.map((i) => `${i.day} ${i.startTime} ${i.location}`));
      expect(new Set(bookings).size).toBe(bookings.length);
    });

    it('les soins respectent le domaine et rien n’est daté du futur', () => {
      const withPlan = new Set(
        files.filter((f) => f.record(now, now).health.hasCarePlan).map((f) => f.firstName),
      );
      for (const care of careRecords(t)) {
        const recordedAt = now;
        const medication = care.medication ? { name: care.medication, paiAndPrescription: true } : null;
        const input = { ...care, childId: care.child, medication, alert: care.alert ?? false };
        expect(createCareRecord({ ...input, id: 'c', recordedBy: care.author, recordedAt }).ok).toBe(true);
        if (medication) expect(withPlan).toContain(care.child);
        expect(team).toContain(care.author);
        for (const f of care.followUps ?? []) {
          expect(team).toContain(f.author);
          expect(care.occurredAt.getTime() + (f.minutesAfter + 5) * 60_000).toBeLessThanOrEqual(
            now.getTime(),
          );
        }
      }
      const dates = [...demoNews(t).map((n) => n.publishedAt), ...directMessages(t).map((m) => m.sentAt)];
      expect(dates.every((d) => d < now)).toBe(true);
    });

    it('les fiches et les pièces jointes sont valides', () => {
      const birthDate = new Date(now.getTime() - 10 * 365.25 * 24 * 60 * 60 * 1000);
      for (const file of files) {
        const child = { id: 'x', firstName: file.firstName, lastName: file.lastName, birthDate };
        expect(registerChild(child, file.record(birthDate, now), now).ok).toBe(true);
      }
      const { fileName, bytes } = specimen('vaccines', 'Maëlys Petit');
      const input = {
        id: 'd',
        childId: 'x',
        kind: 'vaccines' as const,
        fileName,
        uploadedBy: 'u',
        uploadedAt: now,
      };
      expect(createDocument(input, bytes)).toMatchObject({ ok: true, value: { mime: 'application/pdf' } });
    });

    it('les activités sont à venir et citent des membres de l’équipe', () => {
      for (const a of demoActivities(t)) {
        expect(a.startsAt > now).toBe(true);
        expect(parisDay(a.startsAt)).toBe(parisDay(a.endsAt));
        for (const name of [a.author, ...a.messages.map(([author]) => author)]) expect(team).toContain(name);
      }
    });
  },
);

it('les jeunes ajoutés ont des prénoms distincts, pour ne pas confondre les fiches', () => {
  const names = files.map((f) => f.firstName);
  expect(new Set(names).size).toBe(names.length);
  expect(newChildren).toHaveLength(24);
});
