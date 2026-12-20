import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { PasswordHasher } from '../ports/password-hasher.js';
import type { TokenService } from '../ports/token-service.js';
import type { UserRepository } from '../ports/user-repository.js';

export type LoginError = 'INVALID_CREDENTIALS';

export class Login {
  private dummyHash: Promise<string> | undefined;

  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute(input: {
    email: string;
    password: string;
  }): Promise<Result<{ user: User; token: string }, LoginError>> {
    const credentials = await this.users.findCredentialsByEmail(input.email);
    if (!credentials) {
      this.dummyHash ??= this.hasher.hash('timing-protection');
      await this.hasher.verify(input.password, await this.dummyHash);
      return fail('INVALID_CREDENTIALS');
    }

    const valid = await this.hasher.verify(input.password, credentials.passwordHash);
    if (!valid) return fail('INVALID_CREDENTIALS');

    const { user } = credentials;
    const token = await this.tokens.issue({ userId: user.id, role: user.role });
    return ok({ user, token });
  }
}
