import type { Child } from '../../domain/child/child.js';
import { type MissingItem, missingItems } from '../../domain/child/child-record.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { ChildFileRepository } from '../ports/child-file-repository.js';
import type { Clock } from '../ports/clock.js';

export interface ChildListEntry {
  child: Child;
  missing: MissingItem[];
  upcomingCount: number;
}

export class ListChildFiles {
  constructor(
    private readonly files: ChildFileRepository,
    private readonly activities: ActivityRepository,
    private readonly now: Clock,
  ) {}

  async execute(): Promise<ChildListEntry[]> {
    const [files, activities] = await Promise.all([this.files.list(), this.activities.list()]);
    const now = this.now();
    const upcoming = new Map<string, number>();
    for (const activity of activities) {
      if (activity.slot.end <= now) continue;
      for (const { childId } of activity.enrollments) upcoming.set(childId, (upcoming.get(childId) ?? 0) + 1);
    }
    return files.map(({ child, record, documentKinds }) => ({
      child,
      missing: missingItems(record, documentKinds),
      upcomingCount: upcoming.get(child.id) ?? 0,
    }));
  }
}
