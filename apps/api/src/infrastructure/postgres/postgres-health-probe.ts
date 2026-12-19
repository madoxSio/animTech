import type pg from 'pg';
import type { HealthProbe } from '../../application/ports/health-probe.js';

export class PostgresHealthProbe implements HealthProbe {
  readonly name = 'postgres';
  constructor(private readonly pool: pg.Pool) {}

  async check(): Promise<void> {
    await this.pool.query('SELECT 1');
  }
}
