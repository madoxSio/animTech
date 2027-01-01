import { describe, expect, it } from 'vitest';
import type { User } from '../../domain/user/user.js';
import { InMemoryEventBus } from '../../testing/in-memory-event-bus.js';
import { InMemoryInfirmaryRepository } from '../../testing/in-memory-infirmary-repository.js';
import { InMemoryNotificationRepository } from '../../testing/in-memory-notification-repository.js';
import type { ChildRepository } from '../ports/child-repository.js';
import type { UserRepository } from '../ports/user-repository.js';
import { AddFollowUp } from './add-follow-up.js';
import { GetInfirmary } from './get-infirmary.js';
import { RecordCare } from './record-care.js';
import { UpdateInfirmaryInfo } from './update-infirmary-info.js';

const samia: User = { id: 'd1', email: '', displayName: 'Samia', role: 'direction' };
const lea: User = { id: 'u1', email: '', displayName: 'Léa', role: 'animateur' };
const karim: User = { id: 'u2', email: '', displayName: 'Karim', role: 'animateur' };

function setup() {
  let time = new Date('2027-03-01T15:00:00Z');
  let seq = 0;
  const now = () => time;
  const newId = () => `id${++seq}`;
  const repo = new InMemoryInfirmaryRepository();
  const users = { listAll: async () => [samia, lea, karim] } as unknown as UserRepository;
  const children = {
    findById: async (id: string) => (id === 'c1' ? { id } : null),
  } as unknown as ChildRepository;
  const notifications = new InMemoryNotificationRepository();
  const bus = new InMemoryEventBus();
  return {
    repo,
    notifications,
    bus,
    record: new RecordCare(repo, children, users, notifications, bus, newId, now),
    followUp: new AddFollowUp(repo, bus, newId, now),
    get: new GetInfirmary(repo, users, now),
    update: new UpdateInfirmaryInfo(repo, bus),
    later: (hours: number) => (time = new Date(time.getTime() + hours * 3_600_000)),
  };
}

const input = {
  childId: 'c1',
  occurredAt: new Date('2027-03-01T14:50:00Z'),
  circumstances: 'Coup à la tête contre un poteau',
  care: 'Poche de froid',
  medication: null,
  alert: true,
  samuCalled: true,
  firefightersCame: false,
  familyInformed: false,
};

describe('RecordCare', () => {
  it('enregistre le soin et les appels déjà passés, puis prévient la direction', async () => {
    const { record, repo, notifications, bus } = setup();
    expect((await record.execute(lea, input)).ok).toBe(true);

    expect(repo.records[0]?.followUps.map((f) => f.kind)).toEqual(['samu_called']);
    expect(notifications.items.map((n) => n.userId)).toEqual(['d1']);
    expect(notifications.items[0]?.text).toContain('Urgent');
    expect(bus.published.map((e) => e.type)).toEqual(['notification.created', 'infirmary.changed']);
  });

  it('ne met aucune donnée de santé dans la notification', async () => {
    const { record, notifications } = setup();
    await record.execute(lea, input);
    expect(notifications.items[0]?.text).not.toMatch(/tête|froid/);
  });

  it('refuse un jeune inconnu', async () => {
    const { record, repo } = setup();
    expect(await record.execute(lea, { ...input, childId: 'x' })).toEqual({
      ok: false,
      error: 'CHILD_NOT_FOUND',
    });
    expect(repo.records).toHaveLength(0);
  });
});

describe('accès au carnet', () => {
  it('après 24 heures, un collègue ne voit plus le soin et ne peut plus le compléter', async () => {
    const { record, get, followUp, repo, later } = setup();
    await record.execute(lea, input);
    const id = repo.records[0]!.id;
    expect((await get.execute(karim)).records).toHaveLength(1);

    later(25);
    expect((await get.execute(karim)).records).toHaveLength(0);
    expect((await get.execute(lea)).records).toHaveLength(1);
    expect((await get.execute(samia)).records).toHaveLength(1);
    const note = { kind: 'note' as const, text: 'Suite' };
    expect(await followUp.execute(karim, id, note)).toEqual({ ok: false, error: 'RECORD_NOT_FOUND' });
    expect((await followUp.execute(samia, id, note)).ok).toBe(true);
  });
});

describe('UpdateInfirmaryInfo', () => {
  const info = { structureName: 'Test', manager: '', deputy: '', careTeam: '', kitLocation: ' Préau ' };

  it('est réservé à la direction', async () => {
    const { update, repo } = setup();
    expect(await update.execute(lea, info)).toEqual({ ok: false, error: 'FORBIDDEN' });
    expect((await update.execute(samia, info)).ok).toBe(true);
    expect(repo.info?.kitLocation).toBe('Préau');
  });
});
