'use client';

import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CandidatePanel } from './candidate-panel';
import { HeaderBar } from './header-bar';
import { InterviewerPanel } from './interviewer-panel';
import { type InputMode, QUESTIONS, SAMPLE_TRANSCRIPT, type VoiceEngine } from './questions';

const AI_SPEAKING_MS = 3200;
const TRANSCRIPT_WORD_MS = 280;
const TRANSCRIPT_WORDS = SAMPLE_TRANSCRIPT.split(' ');

export function InterviewSimulator() {
  const [questionIndex, setQuestionIndex] = useState(3);
  const [elapsedSeconds, setElapsedSeconds] = useState(14 * 60 + 32);
  const [mode, setMode] = useState<InputMode>('voice');
  const [voiceEngine, setVoiceEngine] = useState<VoiceEngine>('neural');
  const [isAiSpeaking, setIsAiSpeaking] = useState(true);
  const [isListening, setIsListening] = useState(true);
  const [transcriptWordCount, setTranscriptWordCount] = useState(0);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [hasEnded, setHasEnded] = useState(false);

  const isMicDisabled = isAiSpeaking || mode === 'text';
  const isTranscribing = isListening && !isMicDisabled && !hasEnded;
  const transcript = TRANSCRIPT_WORDS.slice(0, transcriptWordCount).join(' ');

  useEffect(() => {
    if (hasEnded) return;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [hasEnded]);

  useEffect(() => {
    if (!isAiSpeaking) return;
    const id = setTimeout(() => setIsAiSpeaking(false), AI_SPEAKING_MS);
    return () => clearTimeout(id);
  }, [isAiSpeaking, questionIndex]);

  useEffect(() => {
    if (!isTranscribing || transcriptWordCount >= TRANSCRIPT_WORDS.length) return;
    const id = setTimeout(() => setTranscriptWordCount((n) => n + 1), TRANSCRIPT_WORD_MS);
    return () => clearTimeout(id);
  }, [isTranscribing, transcriptWordCount]);

  function goToNextQuestion() {
    if (questionIndex >= QUESTIONS.length - 1) {
      setHasEnded(true);
      return;
    }
    setQuestionIndex((i) => i + 1);
    setTranscriptWordCount(0);
    setTypedAnswer('');
    setIsAiSpeaking(true);
  }

  function restart() {
    setQuestionIndex(0);
    setElapsedSeconds(0);
    setTranscriptWordCount(0);
    setTypedAnswer('');
    setIsListening(true);
    setIsAiSpeaking(true);
    setHasEnded(false);
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <HeaderBar
        elapsedSeconds={elapsedSeconds}
        currentQuestionIndex={questionIndex}
        totalQuestions={QUESTIONS.length}
        onEndInterview={() => setHasEnded(true)}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col p-4 md:p-6">
        {hasEnded ? (
          <InterviewEnded answered={questionIndex + 1} onRestart={restart} />
        ) : (
          <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
            <InterviewerPanel
              promptText={QUESTIONS[questionIndex].text}
              difficulty={QUESTIONS[questionIndex].difficulty}
              category={QUESTIONS[questionIndex].category}
              isFollowUp={QUESTIONS[questionIndex].isFollowUp}
              voiceEngine={voiceEngine}
              onVoiceEngineChange={setVoiceEngine}
              onReplay={() => setIsAiSpeaking(true)}
              isSpeaking={isAiSpeaking}
            />
            <CandidatePanel
              mode={mode}
              onModeChange={setMode}
              transcript={transcript}
              typedAnswer={typedAnswer}
              onTypedAnswerChange={setTypedAnswer}
              sessionState={isAiSpeaking ? 'INTERVIEWER_SPEAKING' : 'USER_TURN'}
              handleSubmit={goToNextQuestion}
              handleSkip={goToNextQuestion}
            />
          </div>
        )}
      </main>
    </div>
  );
}

function InterviewEnded({ answered, onRestart }: { answered: number; onRestart: () => void }) {
  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-border bg-card p-10 text-center shadow-sm">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <CheckCircle2 className="size-6 text-foreground" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold text-balance text-foreground">Interview complete</h1>
        <p className="text-pretty text-muted-foreground">
          You worked through {answered} of {QUESTIONS.length} questions. Your feedback report will
          be ready shortly.
        </p>
        <Button onClick={onRestart} size="lg" className="mt-2 h-10 px-4">
          <RotateCcw data-icon="inline-start" aria-hidden="true" />
          Start a new session
        </Button>
      </div>
    </div>
  );
}
