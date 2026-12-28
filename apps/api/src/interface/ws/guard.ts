export type FailAck = (res: { ok: false; error: string }) => void;
export type Guard = (task: () => Promise<void>, ack?: FailAck) => void;

export function createGuard(onError: (error: unknown) => void): Guard {
  let queue = Promise.resolve();
  return (task, ack) => {
    queue = queue.then(task).catch((error: unknown) => {
      onError(error);
      ack?.({ ok: false, error: 'INTERNAL_ERROR' });
    });
  };
}
