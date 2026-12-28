import type pg from 'pg';
import type { UserCredentials, UserRepository } from '../../application/ports/user-repository.js';
import type { Role, User } from '../../domain/user/user.js';

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  role: Role;
  password_hash: string;
}

const toUser = (r: UserRow): User => ({
  id: r.id,
  email: r.email,
  displayName: r.display_name,
  role: r.role,
});

export class PgUserRepository implements UserRepository {
  constructor(private readonly pool: pg.Pool) {}

  async findById(id: string): Promise<User | null> {
    const { rows } = await this.pool.query<UserRow>('SELECT * FROM users WHERE id = $1', [id]);
    return rows[0] ? toUser(rows[0]) : null;
  }

  async findByIds(ids: readonly string[]): Promise<User[]> {
    if (ids.length === 0) return [];
    const { rows } = await this.pool.query<UserRow>('SELECT * FROM users WHERE id = ANY($1::uuid[])', [ids]);
    return rows.map(toUser);
  }

  async listIds(): Promise<string[]> {
    const { rows } = await this.pool.query<{ id: string }>('SELECT id FROM users');
    return rows.map((r) => r.id);
  }

  async listAll(): Promise<User[]> {
    const { rows } = await this.pool.query<UserRow>('SELECT * FROM users ORDER BY display_name');
    return rows.map(toUser);
  }

  async findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    const { rows } = await this.pool.query<UserRow>('SELECT * FROM users WHERE email = lower($1)', [email]);
    const row = rows[0];
    return row ? { user: toUser(row), passwordHash: row.password_hash } : null;
  }
}
