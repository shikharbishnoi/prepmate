'use client';

import React from 'react';
import { AudioLines, CornerDownRight, Sparkles, Volume2 } from 'lucide-react';
import { Badge } from '@web/components/ui/badge';
import { Button } from '@web/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@web/components/ui/select';
import { cn } from '@web/lib/utils';

export type VoiceEngine = 'neural' | 'native';

export type InterviewerPanelProps = {
  promptText: string;
  difficulty?: string;
  category?: string;
  isFollowUp?: boolean;
  orbSlot?: React.ReactNode;
  children?: React.ReactNode;
  voiceEngine: VoiceEngine;
  onVoiceEngineChange: (engine: VoiceEngine) => void;
  onReplay?: () => void;
  isSpeaking?: boolean;
};

const VOICE_ENGINES = [
  { value: 'neural', label: 'Neural' },
  { value: 'native', label: 'Native' },
] as const;

const difficultyStyles: Record<string, string> = {
  Easy: 'bg-secondary text-secondary-foreground',
  Medium: 'bg-foreground/10 text-foreground',
  Hard: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
};

export function InterviewerPanel({
  promptText,
  difficulty = 'Medium',
  category = 'Technical',
  isFollowUp = false,
  orbSlot,
  children,
  voiceEngine,
  onVoiceEngineChange,
  onReplay,
  isSpeaking = false,
}: InterviewerPanelProps) {
  const diffClass = difficultyStyles[difficulty] || 'bg-foreground/10 text-foreground';

  return (
    <section
      aria-labelledby="interviewer-heading"
      className="flex min-h-[560px] flex-col rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={cn('h-6 px-2.5', diffClass)}>{difficulty}</Badge>
          <Badge variant="outline" className="h-6 px-2.5">
            {category}
          </Badge>
          {isFollowUp && (
            <Badge variant="outline" className="h-6 border-dashed px-2.5 text-muted-foreground">
              <CornerDownRight aria-hidden="true" />
              Follow-up
            </Badge>
          )}
        </div>
        <h2
          id="interviewer-heading"
          className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase"
        >
          <Sparkles className="size-3.5" aria-hidden="true" />
          AI Interviewer
        </h2>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-12 py-10 md:gap-16">
        <div className="flex items-center justify-center min-h-[280px] w-full py-6">
          {orbSlot || children}
        </div>
        <p
          className="max-w-xl text-center text-2xl leading-snug font-medium text-balance text-foreground"
          aria-live="polite"
        >
          "{promptText}"
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <div className="flex items-center gap-2">
          <AudioLines className="size-4 text-muted-foreground" aria-hidden="true" />
          <span id="voice-engine-label" className="text-sm text-muted-foreground">
            Voice Engine
          </span>
          <Select
            items={VOICE_ENGINES}
            value={voiceEngine}
            onValueChange={(value) => value && onVoiceEngineChange(value as VoiceEngine)}
          >
            <SelectTrigger size="sm" aria-labelledby="voice-engine-label" className="min-w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VOICE_ENGINES.map((engine) => (
                <SelectItem key={engine.value} value={engine.value}>
                  {engine.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {onReplay && (
          <Button variant="ghost" size="sm" onClick={onReplay} disabled={isSpeaking}>
            <Volume2 data-icon="inline-start" aria-hidden="true" />
            Replay question
          </Button>
        )}
      </div>
    </section>
  );
}
