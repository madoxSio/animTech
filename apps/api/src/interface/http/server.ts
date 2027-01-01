import cookie from '@fastify/cookie';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Authenticate } from '../../application/use-cases/authenticate.js';
import type { GetActivity } from '../../application/use-cases/get-activity.js';
import type { GetMessageImage } from '../../application/use-cases/get-message-image.js';
import type { GetHealth } from '../../application/use-cases/get-health.js';
import type { ListCandidates } from '../../application/use-cases/list-candidates.js';
import type { ListActivities } from '../../application/use-cases/list-activities.js';
import type { Login } from '../../application/use-cases/login.js';
import { activityRoutes } from './routes/activity.routes.js';
import { infirmaryRoutes, type InfirmaryRoutesDeps } from './routes/infirmary.routes.js';
import { eventsRoutes, type EventsRoutesDeps } from '../sse/events.routes.js';
import type { PublishNews } from '../../application/use-cases/publish-news.js';
import type { MarkNotificationsRead } from '../../application/use-cases/mark-notifications-read.js';
import { type ChildRoutesDeps, childRoutes } from './routes/child.routes.js';
import { dashboardRoutes } from './routes/dashboard.routes.js';
import { messageRoutes } from './routes/message.routes.js';
import { newsRoutes } from './routes/news.routes.js';
import { notificationRoutes } from './routes/notification.routes.js';
import { authRoutes } from './routes/auth.routes.js';
import { type PlanningRoutesDeps, planningRoutes } from './routes/planning.routes.js';
import { healthRoutes } from './routes/health.routes.js';

export interface HttpDeps extends EventsRoutesDeps, PlanningRoutesDeps, InfirmaryRoutesDeps, ChildRoutesDeps {
  logLevel: string;
  cookieSecure: boolean;
  sessionTtlSeconds: number;
  getHealth: GetHealth;
  login: Login;
  authenticate: Authenticate;
  listActivities: ListActivities;
  getActivity: GetActivity;
  listCandidates: ListCandidates;
  getMessageImage: GetMessageImage;
  publishNews: PublishNews;
  markNotificationsRead: MarkNotificationsRead;
}

export function buildHttpServer(deps: HttpDeps): FastifyInstance {
  const app = Fastify({ logger: { level: deps.logLevel }, trustProxy: true });

  app.decorateRequest('user', null);
  app.register(cookie);

  app.register(
    async (api) => {
      api.register(healthRoutes(deps.getHealth));
      api.register(authRoutes(deps));
      api.register(activityRoutes(deps));
      api.register(childRoutes(deps));
      api.register(messageRoutes(deps));
      api.register(newsRoutes(deps));
      api.register(notificationRoutes(deps));
      api.register(planningRoutes(deps));
      api.register(dashboardRoutes(deps));
      api.register(infirmaryRoutes(deps));
      api.register(eventsRoutes(deps));
    },
    { prefix: '/api' },
  );

  return app;
}
