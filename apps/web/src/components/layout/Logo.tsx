import Link from 'next/link';
import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-8', className)}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path
        d="M9 10.5A2.5 2.5 0 0 1 11.5 8h9A2.5 2.5 0 0 1 23 10.5v7a2.5 2.5 0 0 1-2.5 2.5H15l-4 3.5V20h.5"
        className="fill-none stroke-primary-foreground"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="13" cy="14" r="1.3" className="fill-primary-foreground" />
      <circle cx="16" cy="14" r="1.3" className="fill-primary-foreground" />
      <circle cx="19" cy="14" r="1.3" className="fill-primary-foreground" />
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
