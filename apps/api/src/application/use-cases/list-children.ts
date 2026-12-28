import type { Child } from '../../domain/child/child.js';
import type { ChildRepository } from '../ports/child-repository.js';

export class ListChildren {
  constructor(private readonly children: ChildRepository) {}

  execute(): Promise<Child[]> {
    return this.children.list();
  }
}
