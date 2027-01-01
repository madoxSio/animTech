import type pg from 'pg';
import type { ChildRepository } from '../../application/ports/child-repository.js';
import type { Child } from '../../domain/child/child.js';

interface ChildRow {
  id: string;
  first_name: string;
  last_name: string;
  birth_date: Date;
}

const toChild = (r: ChildRow): Child => ({
  id: r.id,
  firstName: r.first_name,
  lastName: r.last_name,
  birthDate: r.birth_date,
});

export class PgChildRepository implements ChildRepository {
  constructor(private readonly pool: pg.Pool) {}

  async findById(id: string): Promise<Child | null> {
    const { rows } = await this.pool.query<ChildRow>('SELECT * FROM children WHERE id = $1', [id]);
    return rows[0] ? toChild(rows[0]) : null;
  }

  async list(): Promise<Child[]> {
    const { rows } = await this.pool.query<ChildRow>('SELECT * FROM children ORDER BY first_name, last_name');
    return rows.map(toChild);
  }
}
