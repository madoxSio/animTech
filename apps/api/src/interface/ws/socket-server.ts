import type { ClientToServerEvents, ServerToClientEvents } from '@animtech/shared';
import { createAdapter } from '@socket.io/redis-adapter';
import type { FastifyInstance } from 'fastify';
import type { Redis } from 'ioredis';
import { Server, type Socket } from 'socket.io';
import type { Authenticate } from '../../application/use-cases/authenticate.js';
import type { User } from '../../domain/user/user.js';
import { SESSION_COOKIE } from '../http/plugins/auth.js';

export interface SocketData {
  user: User;
}

export type AppServer = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
export type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

export function createSocketServer(
  app: FastifyInstance,
  authenticate: Authenticate,
  redis: Redis,
): AppServer {
  const io: AppServer = new Server(app.server, {
    path: '/api/socket.io',
    adapter: createAdapter(redis.duplicate(), redis.duplicate()),
  });

  io.use(async (socket, next) => {
    const cookies = app.parseCookie(socket.handshake.headers.cookie ?? '');
    const user = await authenticate.execute(cookies[SESSION_COOKIE]);
    if (!user) return next(new Error('UNAUTHENTICATED'));
    socket.data.user = user;
    next();
  });

  return io;
}
