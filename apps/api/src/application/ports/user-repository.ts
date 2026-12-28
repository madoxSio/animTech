import type { User } from '../../domain/user/user.js';

export interface UserCredentials {
  user: User;
  passwordHash: string;
}

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByIds(ids: readonly string[]): Promise<User[]>;
  listIds(): Promise<string[]>;
  listAll(): Promise<User[]>;
  findCredentialsByEmail(email: string): Promise<UserCredentials | null>;
}
