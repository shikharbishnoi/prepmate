import type { ReactNode } from 'react';
import { BookOpenCheck, CalendarClock, GraduationCap, MessageSquareText } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@web/components/ui/badge';
import { Card, CardContent } from '@web/components/ui/card';
import { Progress } from '@web/components/ui/progress';
import { metrics } from '@web/lib/dashboard-data';

type MetricCardProps = {
  label: string;
  icon: LucideIcon;
  value: ReactNode;
  caption: ReactNode;
  footer?: ReactNode;
};

function MetricCard({ label, icon: Icon, value, caption, footer }: MetricCardProps) {
  return (
    <Card className="gap-0 py-0 shadow-none">
      <CardContent className="flex h-full flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
        </div>
        <div className="flex items-baseline gap-1.5">{value}</div>
        <div className="mt-auto flex flex-col gap-2 text-xs text-muted-foreground">
          {caption}
          {footer}
        </div>
      </CardContent>
    </Card>
  );
}

export function MetricGrid() {
  return (
    <section
      aria-label="Retention and articulation metrics"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      <MetricCard
        label="Daily retention queue"
        icon={CalendarClock}
        value={
          <>
            <span className="text-3xl font-semibold tracking-tight tabular-nums">
              {metrics.dueToday}
            </span>
            <span className="text-sm text-muted-foreground">topics due today</span>
          </>
        }
        caption={
          <div className="flex items-center gap-2">
            <Badge variant="destructive" className="font-mono text-[11px]">
              {metrics.inRetryLoop} in retry loop
            </Badge>
            <span>Next refresh in 4h</span>
          </div>
        }
      />
      <MetricCard
        label="Mastery progress"
        icon={GraduationCap}
        value={
          <>
            <span className="text-3xl font-semibold tracking-tight tabular-nums">
              {metrics.mastered}
            </span>
            <span className="text-sm text-muted-foreground">topics mastered</span>
          </>
        }
        caption={
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="font-mono text-[11px]">
              +{metrics.masteredDelta} this week
            </Badge>
            <span>SM-2 recall streak {'≥'} 5</span>
          </div>
        }
      />
      <MetricCard
        label="Interview readiness"
        icon={MessageSquareText}
        value={
          <>
            <span className="text-3xl font-semibold tracking-tight tabular-nums">
              {metrics.avgScore.toFixed(1)}
            </span>
            <span className="text-sm text-muted-foreground">/ 5.0 avg score</span>
          </>
        }
        caption={<span>Across {metrics.sessions} completed sessions</span>}
        footer={<ScoreSparkline />}
      />
      <MetricCard
        label="Curriculum coverage"
        icon={BookOpenCheck}
        value={
          <>
            <span className="text-3xl font-semibold tracking-tight tabular-nums">
              {metrics.coverage}%
            </span>
            <span className="text-sm text-muted-foreground">completed</span>
          </>
        }
        caption={<span>Across {metrics.activeTracks} active skill tracks</span>}
        footer={<Progress value={metrics.coverage} aria-label="Curriculum coverage" />}
      />
    </section>
  );
}

const recentScores = [3.4, 3.6, 3.5, 3.9, 3.8, 4.0, 3.6, 4.1, 4.3, 4.6, 3.8, 4.5];

function ScoreSparkline() {
  return (
    <div className="flex h-6 items-end gap-1" aria-hidden="true">
      {recentScores.map((score, i) => (
        <span
          key={i}
          className="flex-1 rounded-[2px] bg-muted-foreground/30 last:bg-primary"
          style={{ height: `${Math.max(15, ((score - 3) / 2) * 100)}%` }}
        />
      ))}
    </div>
  );
}
