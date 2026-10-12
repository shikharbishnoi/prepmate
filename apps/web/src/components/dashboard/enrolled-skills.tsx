import Link from 'next/link';
import { Braces, Code2, Cpu, Database, Network, Plus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@web/components/ui/badge';
import { Button } from '@web/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@web/components/ui/card';
import { Progress } from '@web/components/ui/progress';
import { skillTracks, type SkillTrack } from '@web/lib/dashboard-data';

const icons: Record<SkillTrack['icon'], LucideIcon> = {
  code: Code2,
  network: Network,
  database: Database,
  braces: Braces,
  cpu: Cpu,
};

export function EnrolledSkills() {
  return (
    <Card className="gap-0 py-0 shadow-none">
      <CardHeader className="border-b border-border px-4 py-3 [.border-b]:pb-3">
        <CardTitle className="text-sm">Enrolled skills</CardTitle>
        <CardDescription className="text-xs">Topic acquisition per track</CardDescription>
        <CardAction>
          <Button variant="ghost" size="icon-sm" asChild aria-label="Enroll in a new skill track">
            <Link href="/study">
              <Plus aria-hidden="true" />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y divide-border">
          {skillTracks.map((track) => {
            const Icon = icons[track.icon];
            const pct = Math.round((track.acquired / track.total) * 100);
            return (
              <li key={track.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50">
                  <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{track.name}</span>
                    <Badge variant="outline" className="rounded-md text-[10px] font-normal">
                      {track.level}
                    </Badge>
                  </div>
                  <Progress value={pct} aria-label={`${track.name} progress`} />
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {track.acquired}/{track.total} topics · {pct}%
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
