import type { ServerSentEventName, ServerSentEvents } from '@animtech/shared';
import type { FastifyReply } from 'fastify';
import type { User } from '../../domain/user/user.js';
import type { SseClient } from './sse-hub.js';

const HEARTBEAT_MS = 25_000;
const RETRY_MS = 3_000;

export function openSseStream(reply: FastifyReply, user: User, onClose: () => void): SseClient {
  reply.hijack();
  const res = reply.raw;
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write(`retry: ${RETRY_MS}\n\n`);

  const heartbeat = setInterval(() => res.write(': ping\n\n'), HEARTBEAT_MS);
  res.on('close', () => {
    clearInterval(heartbeat);
    onClose();
  });

  return {
    user,
    send<E extends ServerSentEventName>(event: E, data: ServerSentEvents[E]) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    },
  };
}
