import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { buttonVariants } from '@web/components/ui/button';
import { Card, CardContent } from '@web/components/ui/card';
import { Progress } from '@web/components/ui/progress';
import { nextLesson } from '@web/lib/dashboard-data';
import { cn } from '@web/lib/utils';

export function ContinueLesson() {
  const topicId = nextLesson.topicId || 'react-basics';

  return (
    <Card className="gap-0 py-0 shadow-none">
      <CardContent className="flex flex-col gap-4 p-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <BookOpen className="size-3.5" aria-hidden="true" />
          <span>Continue lesson</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{nextLesson.module}</span>
        </div>

        <div className="flex flex-col gap-1.5">
          <h2 className="text-base font-semibold tracking-tight text-balance">
            {nextLesson.title}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
            {nextLesson.summary}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
            <span>{nextLesson.progress}% read</span>
            <span>{nextLesson.readMinutes} min left</span>
          </div>
          <Progress value={nextLesson.progress} aria-label="Lesson reading progress" />
        </div>

        <Link
          href={`/learn/${topicId}`}
          className={cn(buttonVariants({ variant: 'default' }), 'w-full')}
        >
          Continue reading
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}
