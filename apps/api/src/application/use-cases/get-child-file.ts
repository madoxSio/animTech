import type { Activity } from '../../domain/activity/activity.js';
import type { Child } from '../../domain/child/child.js';
import type { ChildDocument } from '../../domain/child/child-document.js';
import {
  type ChildRecord,
  type MissingItem,
  missingItems,
  withoutAdministrativeData,
} from '../../domain/child/child-record.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { ChildFileRepository } from '../ports/child-file-repository.js';
import type { Clock } from '../ports/clock.js';

export interface ChildFileView {
  child: Child;
  record: ChildRecord;
  missing: MissingItem[];
  documents: ChildDocument[] | null;
  upcoming: Activity[];
  past: Activity[];
}

export class GetChildFile {
  constructor(
    private readonly files: ChildFileRepository,
    private readonly activities: ActivityRepository,
    private readonly now: Clock,
  ) {}

  async execute(user: User, childId: string): Promise<ChildFileView | null> {
    const file = await this.files.find(childId);
    if (!file) return null;

    const [documents, activities] = await Promise.all([
      this.files.documents(childId),
      this.activities.list(),
    ]);
    const now = this.now();
    const enrolled = activities
      .filter((a) => a.enrollments.some((e) => e.childId === childId))
      .sort((a, b) => a.slot.start.getTime() - b.slot.start.getTime());
    const isDirection = user.role === 'direction';

    return {
      child: file.child,
      record: isDirection ? file.record : withoutAdministrativeData(file.record),
      missing: missingItems(
        file.record,
        documents.map((d) => d.kind),
      ),
      documents: isDirection ? documents : null,
      upcoming: enrolled.filter((a) => a.slot.end > now),
      past: enrolled.filter((a) => a.slot.end <= now).reverse(),
    };
  }
}
