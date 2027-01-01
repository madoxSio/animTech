import Link from 'next/link';
import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-8', className)}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M11 7.5h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-4.6l-4.3 3.7c-.45.4-1.1.08-1.1-.5V21.5a4 4 0 0 1-4-4v-6a4 4 0 0 1 4-4Z"
        className="fill-primary-foreground"
      />
      <circle cx="11.7" cy="14.5" r="1.55" className="fill-primary" />
      <circle cx="16" cy="14.5" r="1.55" className="fill-primary" />
      <circle cx="20.3" cy="14.5" r="1.55" className="fill-primary" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/activities"
      className={cn('flex items-center gap-2', className)}
      aria-label="animTech, accueil"
    >
      <LogoMark />
      <span className="text-lg tracking-tight">
        <span className="font-medium">anim</span>
        <span className="font-semibold text-primary">Tech</span>
      </span>
    </Link>
  );
}
