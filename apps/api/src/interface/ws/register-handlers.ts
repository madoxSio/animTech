import { type ChatDeps, registerChatHandlers } from './chat.handlers.js';
import { type DirectDeps, registerDirectHandlers } from './direct.handlers.js';
import { type EnrollmentDeps, registerEnrollmentHandlers } from './enrollment.handlers.js';
import { createGuard } from './guard.js';
import { type ModerationDeps, registerModerationHandlers } from './moderation.handlers.js';
import type { AppServer } from './socket-server.js';

export type HandlerDeps = ChatDeps &
  EnrollmentDeps &
  ModerationDeps &
  DirectDeps & { onError: (error: unknown) => void };

export function registerHandlers(io: AppServer, deps: HandlerDeps): void {
  io.on('connection', (socket) => {
    const guard = createGuard(deps.onError);
    registerChatHandlers(io, socket, guard, deps);
    registerEnrollmentHandlers(socket, guard, deps);
    registerModerationHandlers(io, socket, guard, deps);
    registerDirectHandlers(socket, guard, deps);
  });
}
