import type { User } from '../../domain/user/user.js';

export interface UserCredentials {
  user: User;
  passwordHash: string;
}

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findCredentialsByEmail(email: string): Promise<UserCredentials | null>;
}
