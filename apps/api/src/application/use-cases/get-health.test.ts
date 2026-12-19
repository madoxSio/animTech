import { describe, expect, it } from 'vitest';
import type { HealthProbe } from '../ports/health-probe.js';
import { GetHealth } from './get-health.js';

const up = (name: string): HealthProbe => ({ name, check: async () => {} });
const down = (name: string): HealthProbe => ({
  name,
  check: async () => {
    throw new Error('injoignable');
  },
});

describe('GetHealth', () => {
  it('renvoie ok quand toutes les dépendances répondent', async () => {
    const report = await new GetHealth([up('postgres'), up('redis')], () => 12.4).execute();
    expect(report).toEqual({
      status: 'ok',
      dependencies: { postgres: 'up', redis: 'up' },
      uptimeSeconds: 12,
    });
  });

  it('renvoie degraded si une dépendance tombe', async () => {
    const report = await new GetHealth([up('postgres'), down('redis')], () => 0).execute();
    expect(report.status).toBe('degraded');
    expect(report.dependencies.redis).toBe('down');
  });
});
