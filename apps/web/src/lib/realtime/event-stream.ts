'use client';

import type { ServerSentEventName, ServerSentEvents } from '@animtech/shared';
import { useEffect, useEffectEvent } from 'react';

let source: EventSource | null = null;

export function getEventSource(): EventSource {
  source ??= new EventSource('/api/events');
  return source;
}

export function closeEventSource(): void {
  source?.close();
  source = null;
}

export function useServerEvent<E extends ServerSentEventName>(
  event: E,
  handler: (data: ServerSentEvents[E]) => void,
): void {
  const onEvent = useEffectEvent(handler);

  useEffect(() => {
    const es = getEventSource();
    const listener = (e: MessageEvent<string>) => onEvent(JSON.parse(e.data) as ServerSentEvents[E]);
    es.addEventListener(event, listener);
    return () => es.removeEventListener(event, listener);
  }, [event]);
}
