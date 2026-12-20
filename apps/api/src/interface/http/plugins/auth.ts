import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { Role, User } from '../../../domain/user/user.js';

export const SESSION_COOKIE = 'animtech_session';

declare module 'fastify' {
  interface FastifyRequest {
    user: User | null;
  }
}

export function requireAuth(authenticate: Authenticate, roles?: readonly Role[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    request.user = await authenticate.execute(request.cookies[SESSION_COOKIE]);
    if (!request.user) {
      return reply.code(401).send({ error: 'UNAUTHENTICATED', message: 'Connexion requise' });
    }
    if (roles && !roles.includes(request.user.role)) {
      return reply.code(403).send({ error: 'FORBIDDEN', message: 'Accès réservé' });
    }
  };
}
