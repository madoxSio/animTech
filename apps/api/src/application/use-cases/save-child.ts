import type { Child } from '../../domain/child/child.js';
import { type ChildError, type ChildRecord, registerChild } from '../../domain/child/child-record.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ChildFileRepository } from '../ports/child-file-repository.js';
import type { Clock } from '../ports/clock.js';
import type { IdGenerator } from '../ports/id-generator.js';

export type SaveChildError = ChildError | 'FORBIDDEN' | 'CHILD_NOT_FOUND';

export class SaveChild {
  constructor(
    private readonly files: ChildFileRepository,
    private readonly newId: IdGenerator,
    private readonly now: Clock,
  ) {}

  async execute(
    user: User,
    childId: string | null,
    input: Omit<Child, 'id'> & { record: ChildRecord },
  ): Promise<Result<Child, SaveChildError>> {
    if (user.role !== 'direction') return fail('FORBIDDEN');
    if (childId && !(await this.files.find(childId))) return fail('CHILD_NOT_FOUND');

    const { record, ...identity } = input;
    const result = registerChild({ ...identity, id: childId ?? this.newId() }, record, this.now());
    if (!result.ok) return result;

    await this.files.save(result.value.child, result.value.record, user.id, this.now());
    return ok(result.value.child);
  }
}
