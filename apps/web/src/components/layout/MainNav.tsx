'use client';

import { Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ComponentType, useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

export interface NavLink {
  href: string;
  label: string;
}

export interface NavItem extends NavLink {
  icon: ComponentType<{ className?: string }>;
  badge?: number | undefined;
  ariaLabel?: string;
  /** Affiché dans la barre du bas sur mobile (4 au plus). Le reste est dans « Menu ». */
  primary?: boolean;
  views?: NavLink[];
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

const matches = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

const longestMatch = (pathname: string, links: NavLink[]) =>
  links
    .filter((l) => matches(pathname, l.href))
    .sort((a, b) => b.href.length - a.href.length)
    .at(0)?.href;

export function SideNav({ sections }: { sections: NavSection[] }) {
  return (
    <nav aria-label="Navigation principale" className="hidden flex-1 overflow-y-auto p-3 md:block">
      <NavList sections={sections} />
    </nav>
  );
}

export function BottomNav({ sections }: { sections: NavSection[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = sections.flatMap((s) => s.items);
  const primary = items.filter((i) => i.primary);
  const inMenu = items.some((i) => !i.primary && matches(pathname, i.href));
  const hiddenBadge = items.reduce((sum, i) => sum + (i.primary ? 0 : (i.badge ?? 0)), 0);

  return (
    <nav
      aria-label="Navigation mobile"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {primary.map(({ href, label, icon: Icon, badge, ariaLabel }) => (
        <Link
          key={href}
          href={href}
          aria-label={ariaLabel}
          aria-current={matches(pathname, href) ? 'page' : undefined}
          className={cn(TAB, matches(pathname, href) && 'text-primary')}
        >
          <span className="relative">
            <Icon className="size-5" />
            <TabBadge count={badge} />
          </span>
          {label}
        </Link>
      ))}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger className={cn(TAB, inMenu && 'text-primary')}>
          <span className="relative">
            <Menu className="size-5" />
            <TabBadge count={hiddenBadge} />
          </span>
          Menu
        </SheetTrigger>
        <SheetContent side="left" className="gap-0">
          <SheetHeader>
            <SheetTitle>Menu</SheetTitle>
            <SheetDescription className="sr-only">Toutes les pages de l’application</SheetDescription>
          </SheetHeader>
          <nav aria-label="Toutes les pages" className="flex-1 overflow-y-auto px-3 pb-6">
            <NavList sections={sections} allViews onNavigate={() => setOpen(false)} />
          </nav>
        </SheetContent>
      </Sheet>
    </nav>
  );
}

const TAB =
  'flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium text-muted-foreground transition-colors';

function TabBadge({ count }: { count: number | undefined }) {
  if (!count) return null;
  return (
    <span className="absolute -top-1.5 -right-2.5 min-w-4 rounded-full bg-destructive px-1 text-center text-[10px] leading-4 text-white">
      {count}
    </span>
  );
}

function NavList({
  sections,
  allViews = false,
  onNavigate,
}: {
  sections: NavSection[];
  allViews?: boolean;
  onNavigate?: (() => void) | undefined;
}) {
  const pathname = usePathname();

  return (
    <div className="space-y-5">
      {sections
        .filter((section) => section.items.length > 0)
        .map((section) => (
          <div key={section.label} className="space-y-1">
            <p className="px-3 text-xs font-medium text-muted-foreground">{section.label}</p>
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.href}>
                  <NavRow item={item} active={matches(pathname, item.href)} onNavigate={onNavigate} />
                  {item.views && (allViews || matches(pathname, item.href)) && (
                    <ul aria-label={item.label} className="mt-0.5 ml-5 space-y-0.5 border-l pl-3">
                      {item.views.map((view) => {
                        const current = longestMatch(pathname, item.views!) === view.href;
                        return (
                          <li key={view.href}>
                            <Link
                              href={view.href}
                              onClick={onNavigate}
                              aria-current={current ? 'page' : undefined}
                              className={cn(
                                'block rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground',
                                current && 'font-medium text-primary',
                              )}
                            >
                              {view.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
    </div>
  );
}

function NavRow({
  item: { href, label, icon: Icon, badge, ariaLabel, views },
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate: (() => void) | undefined;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-label={ariaLabel}
      aria-current={active && !views ? 'page' : undefined}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
        active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      <Icon className="size-4" />
      {label}
      {badge ? (
        <span className="ml-auto min-w-5 rounded-full bg-destructive px-1.5 text-center text-xs leading-5 text-white">
          {badge}
        </span>
      ) : null}
    </Link>
  );
}
