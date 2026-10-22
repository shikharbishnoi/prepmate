import Link from 'next/link';
import { Flame, Mic, Timer } from 'lucide-react';
import { Badge } from '@web/components/ui/badge';
import { Button } from '@web/components/ui/button';

export interface DashboardHeroProps {
  user: {
    firstName: string;
    streakDays: number;
  };
  dueReviewCount: number;
}

export function DashboardHero({ user, dueReviewCount }: DashboardHeroProps) {
  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  return (
    <section
      aria-labelledby="welcome-heading"
      className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
    >
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {todayFormatted}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 id="welcome-heading" className="text-2xl font-semibold tracking-tight text-balance">
            Welcome back, {user.firstName}
          </h1>
          <Badge variant="outline" className="gap-1 font-mono text-[11px]">
            <Flame aria-hidden="true" />
            {user.streakDays} day streak
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground text-pretty">
          {dueReviewCount > 0
            ? `You have ${dueReviewCount} cards due. Clearing them today keeps your retention curve above 90%.`
            : "You're all caught up! No cards are due right now. Great job keeping your retention on track."}
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button size="lg" className="px-3" asChild>
          <Link href="/study">
            <Timer data-icon="inline-start" aria-hidden="true" />
            {dueReviewCount > 0 ? 'Start due reviews' : 'Explore topics'}
            {dueReviewCount > 0 && (
              <span className="ml-1 rounded bg-primary-foreground/15 px-1.5 font-mono text-xs tabular-nums">
                {dueReviewCount}
              </span>
            )}
          </Link>
        </Button>
        <Button size="lg" variant="outline" className="px-3" asChild>
          <Link href="/interviews">
            <Mic data-icon="inline-start" aria-hidden="true" />
            Launch AI simulator
          </Link>
        </Button>
      </div>
    </section>
  );
}
