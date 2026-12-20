import type { Child } from '../../domain/child/child.js';

export interface ChildRepository {
  findById(id: string): Promise<Child | null>;
  list(): Promise<Child[]>;
}
