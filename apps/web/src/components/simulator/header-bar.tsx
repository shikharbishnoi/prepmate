'use client';

import { Moon, PhoneOff, Sun, Timer } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@web/components/ui/button';
import { Separator } from '@web/components/ui/separator';

export type HeaderBarProps = {
  currentQuestionIndex: number;
  totalQuestions: number;
  elapsedSeconds?: number;
  onEndInterview?: () => void;
};

function formatElapsed(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function HeaderBar({
  currentQuestionIndex,
  totalQuestions,
  elapsedSeconds = 0,
  onEndInterview,
}: HeaderBarProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const currentQuestionNumber = currentQuestionIndex + 1;
  const progress = totalQuestions > 0 ? (currentQuestionNumber / totalQuestions) * 100 : 0;

  return (
    <header className="flex items-center justify-between gap-4 border-b border-border bg-background/80 px-4 py-3 backdrop-blur md:px-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pr-3 pl-1 shadow-xs">
          <span className="flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-sm font-medium text-foreground tabular-nums">
            <Timer className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">Elapsed time</span>
            {formatElapsed(elapsedSeconds)}
          </span>
          <Separator orientation="vertical" className="h-4" />
          <span className="text-sm text-muted-foreground">
            Question{' '}
            <span className="font-medium text-foreground tabular-nums">
              {currentQuestionNumber}
            </span>
            {' / '}
            <span className="tabular-nums">{totalQuestions}</span>
          </span>
        </div>
        <div
          className="hidden h-1.5 w-32 overflow-hidden rounded-full bg-muted lg:block"
          role="progressbar"
          aria-label="Interview progress"
          aria-valuemin={0}
          aria-valuemax={totalQuestions}
          aria-valuenow={currentQuestionNumber}
        >
          <div
            className="h-full rounded-full bg-foreground transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Toggle color theme"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
        >
          <Sun className="hidden size-4 dark:block" aria-hidden="true" />
          <Moon className="size-4 dark:hidden" aria-hidden="true" />
        </Button>
        {onEndInterview && (
          <Button variant="destructive" onClick={onEndInterview}>
            <PhoneOff data-icon="inline-start" aria-hidden="true" />
            End Interview
          </Button>
        )}
      </div>
    </header>
  );
}
