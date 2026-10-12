'use client';

import { useState } from 'react';
import { Keyboard, Mic, MicOff, Send, SkipForward, User, Loader2 } from 'lucide-react';
import { Button } from '@web/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@web/components/ui/tabs';
import { Textarea } from '@web/components/ui/textarea';
import { cn } from '@web/lib/utils';

export type CandidatePanelProps = {
  transcript: string;
  interimText?: string;
  sessionState: 'INTERVIEWER_SPEAKING' | 'USER_TURN' | 'PROCESSING' | 'COMPLETED';
  handleSubmit: () => void;
  handleSkip?: () => void;
  isSubmitting?: boolean;
  mode?: 'voice' | 'text';
  onModeChange?: (mode: 'voice' | 'text') => void;
  typedAnswer?: string;
  onTypedAnswerChange?: (value: string) => void;
  onToggleMic?: () => void;
};

export function CandidatePanel({
  transcript,
  interimText = '',
  sessionState,
  handleSubmit,
  handleSkip,
  isSubmitting = false,
  mode,
  onModeChange,
  typedAnswer,
  onTypedAnswerChange,
  onToggleMic,
}: CandidatePanelProps) {
  const [internalMode, setInternalMode] = useState<'voice' | 'text'>('voice');
  const [internalTyped, setInternalTyped] = useState('');

  const activeMode = mode !== undefined ? mode : internalMode;
  const isVoice = activeMode === 'voice';

  const displayTranscript = interimText
    ? transcript + (transcript ? ' ' : '') + interimText
    : transcript;

  const currentTyped = typedAnswer !== undefined ? typedAnswer : internalTyped;
  const answer = isVoice ? displayTranscript : currentTyped;

  const isAiSpeaking = sessionState === 'INTERVIEWER_SPEAKING';
  const isProcessing = sessionState === 'PROCESSING' || isSubmitting;
  const isUserTurn = sessionState === 'USER_TURN';
  const isMicDisabled = !isUserTurn || !isVoice || isProcessing;
  const showLive = isUserTurn && isVoice && !isMicDisabled;

  const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;

  const micHint = isProcessing
    ? 'Processing response...'
    : isAiSpeaking
      ? 'Mic paused while AI is speaking'
      : !isVoice
        ? 'Mic disabled in Text Mode'
        : showLive
          ? 'Listening — speak now'
          : 'Tap to start speaking';

  const handleModeSelect = (newMode: 'voice' | 'text') => {
    if (onModeChange) onModeChange(newMode);
    setInternalMode(newMode);
  };

  const handleTextChange = (val: string) => {
    if (onTypedAnswerChange) onTypedAnswerChange(val);
    setInternalTyped(val);
  };

  return (
    <section
      aria-labelledby="candidate-heading"
      className="flex min-h-[560px] flex-col rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={activeMode}
          onValueChange={(value) => handleModeSelect(value as 'voice' | 'text')}
        >
          <TabsList className="h-9 bg-muted">
            <TabsTrigger value="voice" className="px-3">
              <Mic className="size-4" aria-hidden="true" />
              Voice Mode
            </TabsTrigger>
            <TabsTrigger value="text" className="px-3">
              <Keyboard className="size-4" aria-hidden="true" />
              Text Mode
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <h2
          id="candidate-heading"
          className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase"
        >
          <User className="size-3.5" aria-hidden="true" />
          You
        </h2>
      </div>

      <div className="relative mt-6 flex flex-1 flex-col">
        <label htmlFor="answer-input" className="sr-only">
          {isVoice ? 'Live transcription' : 'Type your answer'}
        </label>
        <Textarea
          id="answer-input"
          value={answer}
          readOnly={isVoice}
          onChange={(event) => handleTextChange(event.target.value)}
          placeholder={
            isVoice
              ? isUserTurn
                ? 'Speak now, listening...'
                : isAiSpeaking
                  ? 'The interviewer is speaking...'
                  : 'Preparing response...'
              : 'Type your answer here...'
          }
          aria-live={isVoice ? 'polite' : undefined}
          className={cn(
            'min-h-64 flex-1 resize-none rounded-xl border-border bg-muted/40 p-5 text-base leading-relaxed shadow-none md:text-base dark:bg-muted/30',
            isVoice && 'cursor-default',
          )}
        />
        <div className="pointer-events-none absolute right-4 bottom-4 left-4 flex items-center justify-between text-xs text-muted-foreground">
          {isVoice ? (
            <span className="flex items-center gap-2">
              <Waveform active={showLive} />
              {showLive ? 'Live transcription' : 'Transcription paused'}
            </span>
          ) : (
            <span>Markdown supported</span>
          )}
          <span className="tabular-nums">{wordCount} words</span>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            {showLive && (
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-ping rounded-full bg-primary/30 [animation-duration:1.6s]"
              />
            )}
            <button
              type="button"
              onClick={onToggleMic}
              disabled={isMicDisabled}
              aria-pressed={showLive}
              aria-label={showLive ? 'Mute microphone' : 'Unmute microphone'}
              className={cn(
                'relative flex size-14 items-center justify-center rounded-full border transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed',
                showLive
                  ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90'
                  : 'border-border bg-background text-foreground hover:bg-muted',
                isMicDisabled && 'bg-muted text-muted-foreground opacity-60 hover:bg-muted',
              )}
            >
              {showLive ? (
                <Mic className="size-5" aria-hidden="true" />
              ) : (
                <MicOff className="size-5" aria-hidden="true" />
              )}
            </button>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-foreground">
              {showLive ? 'Listening' : 'Microphone'}
            </span>
            <span className="max-w-48 text-xs leading-snug text-muted-foreground">{micHint}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:justify-end">
          {handleSkip && (
            <Button
              variant="ghost"
              size="lg"
              onClick={handleSkip}
              disabled={isProcessing}
              className="px-3"
            >
              <SkipForward data-icon="inline-start" aria-hidden="true" />
              Skip Question
            </Button>
          )}
          <Button
            size="lg"
            onClick={handleSubmit}
            disabled={!answer.trim() || isProcessing}
            className="h-10 px-4"
          >
            {isProcessing ? (
              <Loader2 className="animate-spin size-4" aria-hidden="true" />
            ) : (
              <Send data-icon="inline-start" aria-hidden="true" />
            )}
            {isProcessing ? 'Submitting...' : 'Submit Answer'}
          </Button>
        </div>
      </div>
    </section>
  );
}

function Waveform({ active }: { active: boolean }) {
  return (
    <span className="flex h-3 items-end gap-0.5" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((bar) => (
        <span
          key={bar}
          className={cn(
            'w-0.5 rounded-full bg-foreground/60',
            active ? 'animate-pulse' : 'h-1 opacity-40',
          )}
          style={
            active
              ? { height: `${[60, 100, 40, 80, 50][bar]}%`, animationDelay: `${bar * 120}ms` }
              : undefined
          }
        />
      ))}
    </span>
  );
}
