import type { Result } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import { ActivityPlan } from '../../domain/planning/activity-plan.js';
import type { DemoPlan } from './plannings.js';

export function unwrap<T, E>(result: Result<T, E>): T {
  if (!result.ok) throw new Error(`Donnée de démo refusée par le domaine : ${String(result.error)}`);
  return result.value;
}

/** Rejoue le parcours réel (préparer, envoyer, valider ou renvoyer) avec les règles du domaine. */
export function buildPlan(demo: DemoPlan, author: User, reviewer: User, newId: () => string): ActivityPlan {
  const { weekStart, sentAt, review } = demo;
  const items = demo.items.map((item) => ({ ...item, id: newId() }));
  const draft = unwrap(
    unwrap(ActivityPlan.start({ id: newId(), author, weekStart })).replaceItems(author, 0, items),
  );
  if (!sentAt) return draft;
  const sent = unwrap(draft.submit(author, draft.version, sentAt));
  if (!review) return sent;
  return unwrap(
    review.comment
      ? sent.requestChanges(reviewer, sent.version, review.comment, review.at)
      : sent.approve(reviewer, sent.version, review.at),
  );
}
