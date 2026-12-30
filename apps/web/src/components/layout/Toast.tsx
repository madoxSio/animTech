import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Toast({
  label,
  icon,
  className,
  children,
}: {
  label: string;
  icon: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn(
        'fixed left-1/2 z-50 flex w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 items-center gap-3 rounded-xl border bg-popover px-4 py-3 text-sm text-popover-foreground shadow-lg animate-in fade-in slide-in-from-bottom-4',
        className,
      )}
    >
      <span className="text-primary">{icon}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
