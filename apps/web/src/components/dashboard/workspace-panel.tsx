'use client';

import Link from 'next/link';
import { ArrowUpRight, Clock, Mic, RotateCcw } from 'lucide-react';
import { Badge } from '@web/components/ui/badge';
import { Button } from '@web/components/ui/button';
import { Card, CardContent, CardHeader } from '@web/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@web/components/ui/tabs';
import { cn } from '@web/lib/utils';
import { interviewSessions, studyQueue, type StudyTopic } from '@web/lib/dashboard-data';

export function WorkspacePanel() {
  return (
    <Card className="gap-0 py-0 shadow-none">
      <Tabs defaultValue="queue" className="gap-0">
        <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border px-4 py-3 [.border-b]:pb-3">
          <TabsList variant="line" className="h-8">
            <TabsTrigger value="queue" className="px-2">
              Active study queue
              <span className="rounded bg-muted px-1.5 font-mono text-[10px] tabular-nums text-muted-foreground">
                {studyQueue.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="interviews" className="px-2">
              Recent interview sessions
            </TabsTrigger>
          </TabsList>
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="hidden text-muted-foreground sm:inline-flex"
          >
            <Link href="/study">
              View all
              <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          <TabsContent value="queue">
            <StudyQueueTable />
          </TabsContent>
          <TabsContent value="interviews">
            <InterviewList />
          </TabsContent>
        </CardContent>
      </Tabs>
    </Card>
  );
}

const statusStyles: Record<StudyTopic['status'], string> = {
  due: 'text-muted-foreground',
  retry: 'text-destructive',
  overdue: 'text-foreground font-medium',
};

function StudyQueueTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">Topics scheduled for review today</caption>
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted-foreground">
            <th scope="col" className="px-4 py-2 font-medium">
              Topic
            </th>
            <th scope="col" className="px-2 py-2 font-medium">
              Skill
            </th>
            <th scope="col" className="px-2 py-2 font-medium">
              Tier
            </th>
            <th scope="col" className="px-2 py-2 font-medium">
              Interval
            </th>
            <th scope="col" className="px-4 py-2 text-right font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {studyQueue.map((topic) => (
            <tr
              key={topic.id}
              className="group border-b border-border transition-colors last:border-0 hover:bg-muted/40"
            >
              <td className="px-4 py-2.5">
                <div className="flex flex-col">
                  <span className="font-medium text-foreground">{topic.name}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    EF {topic.easeFactor.toFixed(2)}
                  </span>
                </div>
              </td>
              <td className="px-2 py-2.5">
                <Badge variant="secondary" className="rounded-md font-normal">
                  {topic.skill}
                </Badge>
              </td>
              <td className="px-2 py-2.5">
                <Badge variant="outline" className="rounded-md font-mono text-[11px] font-normal">
                  Tier {topic.tier}
                </Badge>
              </td>
              <td className="px-2 py-2.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 text-xs whitespace-nowrap',
                    statusStyles[topic.status],
                  )}
                >
                  {topic.status === 'retry' ? (
                    <RotateCcw className="size-3" aria-hidden="true" />
                  ) : (
                    <Clock className="size-3" aria-hidden="true" />
                  )}
                  {topic.interval}
                </span>
              </td>
              <td className="px-4 py-2.5 text-right">
                <Button size="xs" variant="outline" asChild aria-label={`Review ${topic.name} now`}>
                  <Link href="/study">Review now</Link>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InterviewList() {
  return (
    <ul className="divide-y divide-border">
      {interviewSessions.map((session) => (
        <li
          key={session.id}
          className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-muted/40 sm:flex-row sm:items-start sm:gap-4"
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50">
            <Mic className="size-3.5 text-muted-foreground" aria-hidden="true" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link href="/interviews" className="text-sm font-medium hover:underline">
                {session.type}
              </Link>
              <Badge variant="secondary" className="rounded-md font-normal">
                {session.skill}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground text-pretty">
              <span className="font-medium text-foreground">AI feedback:</span> {session.feedback}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">
              <time>{session.date}</time> · {session.durationMin} min
            </p>
          </div>
          <Badge
            variant={session.score >= 4 ? 'default' : 'outline'}
            className="shrink-0 rounded-md font-mono text-[11px] tabular-nums"
            aria-label={`Score ${session.score} out of 5`}
          >
            {session.score.toFixed(1)} / 5.0
          </Badge>
        </li>
      ))}
    </ul>
  );
}
