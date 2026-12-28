import { describe, expect, it } from 'vitest';
import type { User } from '../../domain/user/user.js';
import type { PasswordHasher } from '../ports/password-hasher.js';
import type { TokenService } from '../ports/token-service.js';
import type { UserRepository } from '../ports/user-repository.js';
import { Login } from './login.js';

const lea: User = { id: 'u1', email: 'lea@animtech.test', displayName: 'Léa', role: 'animateur' };

const users: UserRepository = {
  findById: async () => null,
  findByIds: async () => [],
  listIds: async () => [],
  listAll: async () => [],
  findCredentialsByEmail: async (email) =>
    email === lea.email ? { user: lea, passwordHash: 'hash:secret' } : null,
};
const hasher: PasswordHasher = {
  hash: async (plain) => `hash:${plain}`,
  verify: async (plain, hash) => hash === `hash:${plain}`,
};
const tokens: TokenService = {
  issue: async (c) => `token-${c.userId}`,
  verify: async () => null,
};

const login = new Login(users, hasher, tokens);

describe('Login', () => {
  it('renvoie un jeton quand le mot de passe est bon', async () => {
    expect(await login.execute({ email: lea.email, password: 'secret' })).toEqual({
      ok: true,
      value: { user: lea, token: 'token-u1' },
    });
  });

  it('refuse un mauvais mot de passe', async () => {
    expect(await login.execute({ email: lea.email, password: 'nope' })).toEqual({
      ok: false,
      error: 'INVALID_CREDENTIALS',
    });
  });

  it('renvoie la même erreur pour un email inconnu', async () => {
    expect(await login.execute({ email: 'x@y.z', password: 'secret' })).toEqual({
      ok: false,
      error: 'INVALID_CREDENTIALS',
    });
  });
});
