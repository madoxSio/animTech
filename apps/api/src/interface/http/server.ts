import cookie from '@fastify/cookie';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Authenticate } from '../../application/use-cases/authenticate.js';
import type { GetActivity } from '../../application/use-cases/get-activity.js';
import type { GetHealth } from '../../application/use-cases/get-health.js';
import type { ListChildren } from '../../application/use-cases/list-children.js';
import type { ListActivities } from '../../application/use-cases/list-activities.js';
import type { Login } from '../../application/use-cases/login.js';
import { activityRoutes } from './routes/activity.routes.js';
import { childRoutes } from './routes/child.routes.js';
import { authRoutes } from './routes/auth.routes.js';
import { healthRoutes } from './routes/health.routes.js';

export interface HttpDeps {
  logLevel: string;
  cookieSecure: boolean;
  sessionTtlSeconds: number;
  getHealth: GetHealth;
  login: Login;
  authenticate: Authenticate;
  listActivities: ListActivities;
  getActivity: GetActivity;
  listChildren: ListChildren;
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
    },
    { prefix: '/api' },
  );

  return app;
}
