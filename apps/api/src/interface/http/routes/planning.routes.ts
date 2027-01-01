import {
  type ApiError,
  ReviewPlanRequestSchema,
  SavePlanRequestSchema,
  VersionSchema,
} from '@animtech/shared';
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { EditPlan } from '../../../application/use-cases/edit-plan.js';
import type { GetTeamPlans } from '../../../application/use-cases/get-team-plans.js';
import type { GetMyPlan } from '../../../application/use-cases/get-my-plan.js';
import type { GetSharedPlanning } from '../../../application/use-cases/get-shared-planning.js';
import type { ListPlansToReview } from '../../../application/use-cases/list-plans-to-review.js';
import type { PlanUseCaseError } from '../../../application/use-cases/plan-error.js';
import type { ReviewPlan } from '../../../application/use-cases/review-plan.js';
import type { SaveMyPlan } from '../../../application/use-cases/save-my-plan.js';
import type { SubmitMyPlan } from '../../../application/use-cases/submit-my-plan.js';
import type { WithdrawMyPlan } from '../../../application/use-cases/withdraw-my-plan.js';
import type { ActivityPlan } from '../../../domain/planning/activity-plan.js';
import { isWeekStart } from '../../../domain/planning/week.js';
import type { Result } from '../../../domain/shared/result.js';
import { isUuid } from '../../validation.js';
import { requireAuth } from '../plugins/auth.js';
import {
  toActivityPlanView,
  toAuthoredPlanView,
  toSharedPlanningView,
  toTeamPlanView,
} from '../presenters.js';

export interface PlanningRoutesDeps {
  authenticate: Authenticate;
  getMyPlan: GetMyPlan;
  saveMyPlan: SaveMyPlan;
  submitMyPlan: SubmitMyPlan;
  withdrawMyPlan: WithdrawMyPlan;
  listPlansToReview: ListPlansToReview;
  reviewPlan: ReviewPlan;
  getSharedPlanning: GetSharedPlanning;
  getTeamPlans: GetTeamPlans;
  editPlan: EditPlan;
}

const STATUS: Partial<Record<PlanUseCaseError, number>> = {
  FORBIDDEN: 403,
  PLAN_NOT_FOUND: 404,
  STALE_VERSION: 409,
  NOT_EDITABLE: 409,
  NOT_SUBMITTED: 409,
  NOT_REVIEWABLE: 409,
};

const INVALID_WEEK: ApiError = { error: 'INVALID_WEEK', message: 'La semaine doit commencer un lundi' };
const INVALID_BODY: ApiError = { error: 'INVALID_BODY', message: 'Planning invalide' };

function sendPlan(reply: FastifyReply, result: Result<ActivityPlan, PlanUseCaseError>) {
  if (result.ok) return reply.send(toActivityPlanView(result.value));
  return reply
    .code(STATUS[result.error] ?? 400)
    .send({ error: result.error, message: 'Action refusée sur ce planning' });
}

export function planningRoutes(deps: PlanningRoutesDeps): FastifyPluginAsync {
  return async (app) => {
    type Week = { Params: { week: string } };
    const anyone = { preHandler: requireAuth(deps.authenticate) };
    const animateur = { preHandler: requireAuth(deps.authenticate, ['animateur']) };
    const direction = { preHandler: requireAuth(deps.authenticate, ['direction']) };

    app.get<Week>('/planning/:week', anyone, async (request, reply) => {
      if (!isWeekStart(request.params.week)) return reply.code(400).send(INVALID_WEEK);
      return toSharedPlanningView(await deps.getSharedPlanning.execute(request.user!, request.params.week));
    });

    app.get<Week>('/plans/mine/:week', animateur, async (request, reply) => {
      if (!isWeekStart(request.params.week)) return reply.code(400).send(INVALID_WEEK);
      const plan = await deps.getMyPlan.execute(request.user!, request.params.week);
      return { plan: plan && toActivityPlanView(plan) };
    });

    app.put<Week>('/plans/mine/:week', animateur, async (request, reply) => {
      const weekStart = request.params.week;
      if (!isWeekStart(weekStart)) return reply.code(400).send(INVALID_WEEK);
      const body = SavePlanRequestSchema.safeParse(request.body);
      if (!body.success) return reply.code(400).send(INVALID_BODY);
      return sendPlan(reply, await deps.saveMyPlan.execute(request.user!, { weekStart, ...body.data }));
    });

    for (const [action, useCase] of [
      ['submit', deps.submitMyPlan],
      ['withdraw', deps.withdrawMyPlan],
    ] as const) {
      app.post<Week>(`/plans/mine/:week/${action}`, animateur, async (request, reply) => {
        const weekStart = request.params.week;
        if (!isWeekStart(weekStart)) return reply.code(400).send(INVALID_WEEK);
        const body = VersionSchema.safeParse(request.body);
        if (!body.success) return reply.code(400).send(INVALID_BODY);
        return sendPlan(reply, await useCase.execute(request.user!, { weekStart, ...body.data }));
      });
    }

    app.get('/plans/to-review', direction, async () => {
      const plans = await deps.listPlansToReview.execute();
      return plans.map(toAuthoredPlanView);
    });

    app.get<Week>('/plans/team/:week', direction, async (request, reply) => {
      if (!isWeekStart(request.params.week)) return reply.code(400).send(INVALID_WEEK);
      return (await deps.getTeamPlans.execute(request.params.week)).map(toTeamPlanView);
    });

    app.put<{ Params: { id: string } }>('/plans/:id', direction, async (request, reply) => {
      const body = SavePlanRequestSchema.safeParse(request.body);
      if (!body.success) return reply.code(400).send(INVALID_BODY);
      if (!isUuid(request.params.id)) return sendPlan(reply, { ok: false, error: 'PLAN_NOT_FOUND' });
      return sendPlan(
        reply,
        await deps.editPlan.execute(request.user!, { planId: request.params.id, ...body.data }),
      );
    });

    app.post<{ Params: { id: string } }>('/plans/:id/review', direction, async (request, reply) => {
      const body = ReviewPlanRequestSchema.safeParse(request.body);
      if (!body.success) return reply.code(400).send(INVALID_BODY);
      if (!isUuid(request.params.id)) return sendPlan(reply, { ok: false, error: 'PLAN_NOT_FOUND' });
      const { version, ...decision } = body.data;
      return sendPlan(
        reply,
        await deps.reviewPlan.execute(request.user!, { planId: request.params.id, version, decision }),
      );
    });
  };
}
