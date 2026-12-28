import type { Ack } from '@animtech/shared';
import { SocketError } from './errors';

export const ACK_TIMEOUT_MS = 5000;

export function settle<T>(resolve: (data: T) => void, reject: (error: SocketError) => void) {
  return (timeout: Error | null, res: Ack<T>) => {
    if (timeout) return reject(new SocketError('TIMEOUT'));
    if (!res.ok) return reject(new SocketError(res.error));
    resolve(res.data);
  };
}
