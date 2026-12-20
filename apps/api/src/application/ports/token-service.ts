import type { Role } from '../../domain/user/user.js';

export interface SessionClaims {
  userId: string;
  role: Role;
}

export interface TokenService {
  issue(claims: SessionClaims): Promise<string>;
  verify(token: string): Promise<SessionClaims | null>;
}
