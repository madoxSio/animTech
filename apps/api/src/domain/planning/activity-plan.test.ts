import { describe, expect, it } from 'vitest';
import type { User } from '../user/user.js';
import { ActivityPlan, type PlanItem } from './activity-plan.js';

const lea: User = { id: 'u1', email: 'lea@animtech.test', displayName: 'Léa', role: 'animateur' };
const karim: User = { ...lea, id: 'u2', displayName: 'Karim' };
const samia: User = { ...lea, id: 'd1', displayName: 'Samia', role: 'direction' };
const now = new Date('2027-01-02T10:00:00Z');

const item = (over: Partial<PlanItem> = {}): PlanItem => ({
  id: 'i1',
  day: '2027-01-04',
  startTime: '10:00',
  endTime: '11:30',
  title: 'Fresque',
  location: 'Salle 1',
  ageGroup: '6-11',
  notes: '',
  ...over,
});

function draft(items: PlanItem[] = []): ActivityPlan {
  const started = ActivityPlan.start({ id: 'p1', author: lea, weekStart: '2027-01-04' });
  if (!started.ok) throw new Error(started.error);
  const filled = started.value.replaceItems(lea, 0, items);
  if (!filled.ok) throw new Error(filled.error);
  return filled.value;
}

function submitted(): ActivityPlan {
  const result = draft([item()]).submit(lea, 1, now);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

const refused = (error: string) => ({ ok: false, error });

describe('ActivityPlan : préparation', () => {
  it('réserve les plannings aux animateurs, à partir d’un lundi', () => {
    expect(ActivityPlan.start({ id: 'p', author: samia, weekStart: '2027-01-04' })).toEqual(
      refused('FORBIDDEN'),
    );
    expect(ActivityPlan.start({ id: 'p', author: lea, weekStart: '2027-01-05' })).toEqual(
      refused('DAY_OUTSIDE_WEEK'),
    );
  });

  it('range les créneaux par jour puis par heure', () => {
    const plan = draft([
      item({ id: 'c', day: '2027-01-05' }),
      item({ id: 'b', startTime: '14:00', endTime: '15:00' }),
      item({ id: 'a' }),
    ]);
    expect(plan.items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });

  it.each([
    ['EMPTY_TITLE', { title: '  ' }],
    ['TITLE_TOO_LONG', { title: 'x'.repeat(121) }],
    ['INVALID_TIME', { startTime: '11:30' }],
    ['INVALID_TIME', { endTime: '25:00' }],
    ['DAY_OUTSIDE_WEEK', { day: '2027-01-11' }],
  ])('refuse un créneau invalide (%s)', (error, over) => {
    expect(draft().replaceItems(lea, 1, [item(over)])).toEqual(refused(error));
  });

  it('refuse deux créneaux qui se chevauchent, accepte bout à bout', () => {
    const next = (startTime: string) => item({ id: 'i2', startTime, endTime: '12:30' });
    expect(draft().replaceItems(lea, 1, [item(), next('11:00')])).toEqual(refused('SLOT_OVERLAP'));
    expect(draft().replaceItems(lea, 1, [item(), next('11:30')]).ok).toBe(true);
  });

  it('refuse un autre animateur et une version dépassée', () => {
    expect(draft().replaceItems(karim, 1, [item()])).toEqual(refused('FORBIDDEN'));
    expect(draft().replaceItems(lea, 0, [item()])).toEqual(refused('STALE_VERSION'));
  });
});

describe('ActivityPlan : envoi et validation', () => {
  it('n’envoie pas un planning vide', () => {
    expect(draft().submit(lea, 1, now)).toEqual(refused('EMPTY_PLAN'));
  });

  it('se verrouille une fois envoyé, puis se reprend', () => {
    const plan = submitted();
    expect(plan.replaceItems(lea, plan.version, [item()])).toEqual(refused('NOT_EDITABLE'));
    const back = plan.withdraw(lea, plan.version);
    expect(back.ok && back.value.status).toBe('draft');
  });

  it('est validé par la direction seulement', () => {
    const plan = submitted();
    expect(plan.approve(lea, plan.version, now)).toEqual(refused('FORBIDDEN'));
    const approved = plan.approve(samia, plan.version, now);
    expect(approved.ok && approved.value).toMatchObject({ status: 'approved', reviewedBy: 'd1' });
  });

  it('ne se valide ni en brouillon, ni sur une version que la direction n’a pas lue', () => {
    expect(draft([item()]).approve(samia, 1, now)).toEqual(refused('NOT_REVIEWABLE'));
    expect(submitted().approve(samia, 1, now)).toEqual(refused('STALE_VERSION'));
  });

  it('se renvoie avec un motif obligatoire, puis redevient modifiable', () => {
    const plan = submitted();
    expect(plan.requestChanges(samia, plan.version, ' ', now)).toEqual(refused('EMPTY_COMMENT'));
    const sent = plan.requestChanges(samia, plan.version, 'Prévois un repli', now);
    if (!sent.ok) throw new Error(sent.error);
    expect(sent.value.reviewComment).toBe('Prévois un repli');
    const again = sent.value.submit(lea, sent.value.version, now);
    expect(again.ok && again.value).toMatchObject({ status: 'submitted', reviewComment: null });
  });

  it('laisse la direction modifier un planning envoyé, sans changer son état ni le vider', () => {
    const plan = submitted();
    const edited = plan.replaceItems(samia, plan.version, [item({ title: 'Fresque géante' })]);
    expect(edited.ok && edited.value).toMatchObject({
      status: 'submitted',
      items: [{ title: 'Fresque géante' }],
    });
    expect(plan.replaceItems(samia, plan.version, [])).toEqual(refused('EMPTY_PLAN'));
  });

  it('interdit à la direction de toucher à un brouillon', () => {
    expect(draft([item()]).replaceItems(samia, 1, [item()])).toEqual(refused('NOT_EDITABLE'));
  });

  it('se rouvre après validation', () => {
    const plan = submitted();
    const approved = plan.approve(samia, plan.version, now);
    if (!approved.ok) throw new Error(approved.error);
    const reopened = approved.value.requestChanges(samia, approved.value.version, 'Pluie mardi', now);
    expect(reopened.ok && reopened.value.status).toBe('changes_requested');
  });
});
