import { beforeEach, describe, expect, it } from 'vitest';
import type { User } from '../../domain/user/user.js';
import { InMemoryActivityPlanRepository } from '../../testing/in-memory-activity-plan-repository.js';
import { InMemoryEventBus } from '../../testing/in-memory-event-bus.js';
import { InMemoryNotificationRepository } from '../../testing/in-memory-notification-repository.js';
import { Activity } from '../../domain/activity/activity.js';
import { TimeSlot } from '../../domain/shared/time-slot.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { UserRepository } from '../ports/user-repository.js';
import { AnnouncePlanChange } from './announce-plan-change.js';
import { EditPlan } from './edit-plan.js';
import { GetTeamPlans } from './get-team-plans.js';
import { GetSharedPlanning } from './get-shared-planning.js';
import { ListPlansToReview } from './list-plans-to-review.js';
import { ReviewPlan } from './review-plan.js';
import { SaveMyPlan } from './save-my-plan.js';
import { SubmitMyPlan } from './submit-my-plan.js';
import { WithdrawMyPlan } from './withdraw-my-plan.js';

const lea: User = { id: 'u1', email: 'lea@animtech.test', displayName: 'Léa', role: 'animateur' };
const karim: User = { ...lea, id: 'u2', displayName: 'Karim' };
const samia: User = { ...lea, id: 'd1', displayName: 'Samia', role: 'direction' };
const everyone = [lea, karim, samia];

const weekStart = '2027-01-04';
const items = [
  {
    day: '2027-01-04',
    startTime: '10:00',
    endTime: '11:00',
    title: 'Fresque',
    location: 'Salle 1',
    ageGroup: 'all' as const,
    notes: '',
  },
];

const activityOn = (id: string, start: string, end: string) =>
  Activity.restore({
    id,
    title: id,
    slot: TimeSlot.create(new Date(start), new Date(end)),
    capacity: 10,
    staffCount: 1,
    status: 'open',
    enrollments: [],
    version: 0,
  });

function setup() {
  const plans = new InMemoryActivityPlanRepository();
  const users = {
    listAll: async () => everyone,
    findByIds: async (ids: readonly string[]) => everyone.filter((u) => ids.includes(u.id)),
  } as unknown as UserRepository;
  const activities = {
    list: async () => [
      activityOn('dimanche-avant', '2027-01-03T10:00:00Z', '2027-01-03T12:00:00Z'),
      activityOn('lundi-minuit-paris', '2027-01-03T23:30:00Z', '2027-01-04T01:00:00Z'),
      activityOn('dimanche', '2027-01-10T10:00:00Z', '2027-01-10T12:00:00Z'),
      activityOn('lundi-suivant', '2027-01-11T10:00:00Z', '2027-01-11T12:00:00Z'),
    ],
  } as unknown as ActivityRepository;
  const notifications = new InMemoryNotificationRepository();
  const bus = new InMemoryEventBus();
  const now = () => new Date('2027-01-02T10:00:00Z');
  let seq = 0;
  const newId = () => `id${++seq}`;
  const announce = new AnnouncePlanChange(notifications, bus, newId, now);
  return {
    plans,
    notifications,
    bus,
    save: new SaveMyPlan(plans, newId),
    submit: new SubmitMyPlan(plans, users, announce, now),
    withdraw: new WithdrawMyPlan(plans, announce),
    review: new ReviewPlan(plans, announce, now),
    toReview: new ListPlansToReview(plans, users),
    edit: new EditPlan(plans, announce, newId),
    team: new GetTeamPlans(plans, users),
    shared: new GetSharedPlanning(plans, activities, users),
  };
}

describe('planning d’activités', () => {
  let t: ReturnType<typeof setup>;
  beforeEach(() => {
    t = setup();
  });

  async function submitted() {
    await t.save.execute(lea, { weekStart, version: 0, items });
    const result = await t.submit.execute(lea, { weekStart, version: 1 });
    if (!result.ok) throw new Error(result.error);
    return result.value;
  }

  it('garde le brouillon pour soi : ni notification, ni planning commun', async () => {
    await t.save.execute(lea, { weekStart, version: 0, items });
    expect(t.bus.published).toEqual([]);
    expect(await t.toReview.execute()).toEqual([]);
    expect((await t.shared.execute(lea, weekStart)).plans).toEqual([]);
  });

  it('envoie à la direction, qui est notifiée', async () => {
    await submitted();
    expect((await t.toReview.execute()).map((p) => p.author.displayName)).toEqual(['Léa']);
    expect(t.notifications.items).toMatchObject([
      { userId: 'd1', kind: 'planning', link: '/planning/review' },
    ]);
    expect(t.notifications.items[0]!.text).toContain('semaine du 4 janvier');
    expect(t.bus.published.map((e) => e.type)).toEqual(['planning.changed', 'notification.created']);
  });

  it('entre dans le planning commun une fois validé, et prévient l’animateur', async () => {
    const plan = await submitted();
    expect((await t.shared.execute(lea, weekStart)).plans).toEqual([]);

    const decision = { type: 'approve' } as const;
    await t.review.execute(samia, { planId: plan.id, version: plan.version, decision });

    const shared = await t.shared.execute(lea, weekStart);
    expect(shared.plans.map((p) => p.author.displayName)).toEqual(['Léa']);
    expect(await t.toReview.execute()).toEqual([]);
    expect(t.notifications.items.at(-1)).toMatchObject({
      userId: 'u1',
      link: '/planning/mine?week=2027-01-04',
    });
  });

  it('montre aussi le prévu (envoyé, pas encore validé) à la direction seulement', async () => {
    await submitted();
    expect((await t.shared.execute(samia, weekStart)).plans).toHaveLength(1);
    expect((await t.shared.execute(lea, weekStart)).plans).toHaveLength(0);
  });

  it('liste chaque animateur, sans montrer les brouillons', async () => {
    await submitted();
    await t.save.execute(karim, { weekStart, version: 0, items });
    const team = await t.team.execute(weekStart);
    expect(team.map((m) => [m.author.displayName, m.plan?.status ?? null])).toEqual([
      ['Léa', 'submitted'],
      ['Karim', null],
    ]);
  });

  it('laisse la direction modifier, et ne notifie qu’une fois pour plusieurs retouches', async () => {
    const plan = await submitted();
    for (const version of [plan.version, plan.version + 1]) {
      const result = await t.edit.execute(samia, { planId: plan.id, version, items });
      expect(result.ok).toBe(true);
    }
    expect(t.notifications.items.filter((n) => n.userId === 'u1')).toHaveLength(1);
    expect(await t.edit.execute(karim, { planId: plan.id, version: plan.version + 2, items })).toEqual({
      ok: false,
      error: 'FORBIDDEN',
    });
  });

  it('ajoute les activités de la semaine, comptée à l’heure de Paris', async () => {
    const { activities } = await t.shared.execute(lea, weekStart);
    expect(activities.map((a) => a.id)).toEqual(['lundi-minuit-paris', 'dimanche']);
  });

  it('renvoie avec le motif dans la notification', async () => {
    const plan = await submitted();
    const decision = { type: 'request-changes', comment: 'Prévois un repli' } as const;
    await t.review.execute(samia, { planId: plan.id, version: plan.version, decision });
    expect(t.notifications.items.at(-1)!.text).toContain('Prévois un repli');
  });

  it('refuse de valider un planning repris puis renvoyé entre-temps', async () => {
    const seen = await submitted();
    await t.withdraw.execute(lea, { weekStart, version: seen.version });
    await t.submit.execute(lea, { weekStart, version: seen.version + 1 });
    const decision = { type: 'approve' } as const;
    expect(await t.review.execute(samia, { planId: seen.id, version: seen.version, decision })).toEqual({
      ok: false,
      error: 'STALE_VERSION',
    });
  });

  it('signale une écriture concurrente', async () => {
    await t.save.execute(lea, { weekStart, version: 0, items });
    expect(await t.save.execute(lea, { weekStart, version: 0, items })).toEqual({
      ok: false,
      error: 'STALE_VERSION',
    });
  });

  it('ne trouve rien pour un animateur sans planning', async () => {
    expect(await t.submit.execute(karim, { weekStart, version: 0 })).toEqual({
      ok: false,
      error: 'PLAN_NOT_FOUND',
    });
  });
});
