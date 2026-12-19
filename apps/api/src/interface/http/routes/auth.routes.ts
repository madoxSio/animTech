import { LoginRequestSchema } from '@animtech/shared';
import type { FastifyPluginAsync } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { Login } from '../../../application/use-cases/login.js';
import { SESSION_COOKIE, requireAuth } from '../plugins/auth.js';
import { toAuthUser } from '../presenters.js';

export interface AuthRoutesDeps {
  login: Login;
  authenticate: Authenticate;
  cookieSecure: boolean;
  sessionTtlSeconds: number;
}

export function authRoutes(deps: AuthRoutesDeps): FastifyPluginAsync {
  return async (app) => {
    app.post('/auth/login', async (request, reply) => {
      const body = LoginRequestSchema.safeParse(request.body);
      if (!body.success) {
        return reply.code(400).send({ error: 'INVALID_BODY', message: 'Email et mot de passe requis' });
      }

      const result = await deps.login.execute(body.data);
      if (!result.ok) {
        return reply.code(401).send({ error: result.error, message: 'Identifiants invalides' });
      }

      return reply
        .setCookie(SESSION_COOKIE, result.value.token, {
          httpOnly: true,
          sameSite: 'lax',
          secure: deps.cookieSecure,
          path: '/',
          maxAge: deps.sessionTtlSeconds,
        })
        .send(toAuthUser(result.value.user));
    });

    app.post('/auth/logout', async (_request, reply) => {
      return reply.clearCookie(SESSION_COOKIE, { path: '/' }).code(204).send();
    });

    app.get('/auth/me', { preHandler: requireAuth(deps.authenticate) }, async (request) => {
      return toAuthUser(request.user!);
    });
  };
}
