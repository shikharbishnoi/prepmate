import Link from 'next/link';
import { Bell, Search } from 'lucide-react';
import { Button } from '@web/components/ui/button';
import { ThemeToggle } from '@web/components/ui/theme-toggle';

const navItems = [
  { label: 'Dashboard', href: '/', active: true },
  { label: 'Reviews', href: '/study' },
  { label: 'Learn', href: '/study' },
  { label: 'Interviews', href: '/interviews' },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span
            aria-hidden="true"
            className="flex size-6 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground"
          >
            P
          </span>
          <span className="text-sm">PrepMate</span>
        </Link>

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  aria-current={item.active ? 'page' : undefined}
                  className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:font-medium"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            className="hidden h-8 w-56 items-center gap-2 rounded-lg border border-border bg-muted/40 px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted lg:flex"
          >
            <Search className="size-3.5" aria-hidden="true" />
            <span>Search topics…</span>
            <kbd className="ml-auto rounded border border-border bg-background px-1.5 font-mono text-[10px]">
              {'⌘K'}
            </kbd>
          </button>
          <Button variant="ghost" size="icon-sm" aria-label="Notifications">
            <Bell className="size-4" aria-hidden="true" />
          </Button>
          <ThemeToggle />
          <div
            aria-label="Shikhar's account"
            role="img"
            className="ml-1 flex size-7 items-center justify-center rounded-full border border-border bg-muted text-xs font-medium"
          >
            SB
          </div>
        </div>
      </div>
    </header>
  );
}
