import type { HealthReport } from '@animtech/shared';
import type { HealthProbe } from '../ports/health-probe.js';

export class GetHealth {
  constructor(
    private readonly probes: readonly HealthProbe[],
    private readonly uptime: () => number,
  ) {}

  async execute(): Promise<HealthReport> {
    const results = await Promise.allSettled(this.probes.map((p) => p.check()));

    const dependencies: HealthReport['dependencies'] = {};
    results.forEach((result, i) => {
      const probe = this.probes[i]!;
      dependencies[probe.name] = result.status === 'fulfilled' ? 'up' : 'down';
    });

    const allUp = Object.values(dependencies).every((s) => s === 'up');
    return {
      status: allUp ? 'ok' : 'degraded',
      dependencies,
      uptimeSeconds: Math.round(this.uptime()),
    };
  }
}
