'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export function ChatScroller({
  label,
  watch,
  className,
  children,
}: {
  label: string;
  watch: unknown;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = ref.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [watch]);

  return (
    <ul ref={ref} aria-label={label} className={cn('flex flex-col gap-2 overflow-y-auto p-4', className)}>
      {children}
    </ul>
  );
}
