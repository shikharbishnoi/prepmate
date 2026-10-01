'use client';

import { useEffect, useState, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useAuthStore } from '@web/store/auth-store';
import {
  useInterviewSession,
  useSubmitResponse,
  useEvaluateAndComplete,
} from '@web/hooks/use-interviews';
import { Card, CardHeader, CardTitle, CardContent } from '@web/components/ui/card';
import { Button } from '@web/components/ui/button';
import { AIOrb, OrbState } from '@web/components/ui/ai-orb';
import { CheckCircle2, Loader2 } from 'lucide-react';

type SessionState = 'INTERVIEWER_SPEAKING' | 'USER_TURN' | 'PROCESSING' | 'COMPLETED';

export default function SimulatorPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const { sessionId: rawSessionId } = use(params);
  const sessionId = parseInt(rawSessionId, 10);

  const { data, isLoading } = useInterviewSession(sessionId);
  const submitMutation = useSubmitResponse();
  const evaluateMutation = useEvaluateAndComplete();

  // Navigation State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  // State Machine
  const [sessionState, setSessionState] = useState<SessionState>('INTERVIEWER_SPEAKING');
  const [transcript, setTranscript] = useState('');

  // Refs for Mic Hack and TTS
  const recognitionRef = useRef<any>(null);
  const userFinishedRef = useRef<boolean>(false);
  const lastSpokenRef = useRef<string>('');
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const sessionQuestions = data?.sessionQuestions || [];
  const currentQuestion = sessionQuestions[currentQuestionIndex];

  // Setup Web Speech API
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
          let currentTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            currentTranscript += event.results[i][0].transcript;
          }
          setTranscript(currentTranscript);
        };

        recognition.onerror = (event: any) => {
          console.error('Speech recognition error', event.error);
          if (event.error === 'not-allowed') {
            toast.error('Microphone access denied.');
          }
        };

        // THE MIC HACK: Prevent aggressive browser cutoff
        recognition.onend = () => {
          if (!userFinishedRef.current) {
            // User didn't click "I'm Done". The browser just paused. Restart listening immediately!
            try {
              recognition.start();
            } catch (e) {
              console.error('Failed to restart recognition', e);
            }
          }
        };

        recognitionRef.current = recognition;
      }

      if (window.speechSynthesis) {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.getVoices();
        };
      }
    }
  }, []);

  // Handle Question Change -> Trigger TTS
  useEffect(() => {
    if (sessionState === 'COMPLETED') return;

    if (data?.session?.status === 'IN_PROGRESS' && currentQuestion) {
      const textToRead = currentQuestion.promptText;

      // Reset state for the new question
      setSessionState('INTERVIEWER_SPEAKING');
      setTranscript('');
      userFinishedRef.current = false;

      // Stop mic if running
      if (recognitionRef.current) {
        userFinishedRef.current = true;
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }

      if (typeof window !== 'undefined' && window.speechSynthesis) {
        if (lastSpokenRef.current === textToRead) return; // Prevent duplicate reads

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(textToRead);
        utterance.lang = 'en-US';
        utterance.rate = 0.95;

        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          const preferredVoice =
            voices.find((v: any) => v.name === 'Google UK English Female') ||
            voices.find((v: any) => v.name === 'Google US English') ||
            voices.find((v: any) => v.name === 'Daniel') ||
            voices.find((v: any) => v.lang.startsWith('en'));
          if (preferredVoice) utterance.voice = preferredVoice;
        }

        // Handoff logic: when TTS finishes, start the user's turn
        utterance.onend = () => {
          setSessionState('USER_TURN');
          userFinishedRef.current = false;
          if (recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch (e) {
              console.error(e);
            }
          }
        };

        lastSpokenRef.current = textToRead;

        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
          window.speechSynthesis.speak(utterance);
        }, 500);
      }
    }

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentQuestionIndex, data?.session?.status, currentQuestion]);

  const handleDoneAnswering = () => {
    // 1. Permanently stop the mic
    userFinishedRef.current = true;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }

    // 2. Set processing state
    setSessionState('PROCESSING');

    // 3. Submit transcript (no score required in Simulator Mode)
    submitMutation.mutate(
      {
        sessionId,
        interviewQuestionId: currentQuestion.id,
        transcript: transcript || '(No transcript provided)',
      },
      {
        onSuccess: () => {
          if (currentQuestionIndex + 1 < sessionQuestions.length) {
            // Next question
            setCurrentQuestionIndex((prev) => prev + 1);
          } else {
            // Done with all questions -> Trigger AI Evaluation
            triggerFinalEvaluation();
          }
        },
        onError: () => {
          toast.error('Failed to submit response.');
          setSessionState('USER_TURN');
        },
      },
    );
  };

  const triggerFinalEvaluation = () => {
    setSessionState('COMPLETED');
    evaluateMutation.mutate(sessionId, {
      onSuccess: () => {
        toast.success('AI Evaluation Complete!');
      },
      onError: () => {
        toast.error('AI Evaluation failed.');
      },
    });
  };

  if (!isAuthenticated || isLoading)
    return (
      <div className="flex justify-center p-20">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    );

  // Handle completed evaluation UI
  if (data?.session?.status === 'COMPLETED' || sessionState === 'COMPLETED') {
    if (evaluateMutation.isPending) {
      return (
        <div className="container max-w-2xl mx-auto py-20 text-center space-y-8">
          <AIOrb state="processing" className="mx-auto scale-150 mb-12" />
          <h2 className="text-3xl font-bold">Analyzing your interview...</h2>
          <p className="text-muted-foreground text-lg">
            Our AI is holistically reviewing your responses.
          </p>
        </div>
      );
    }

    return (
      <div className="container max-w-4xl mx-auto py-12 space-y-8">
        <div className="text-center space-y-4">
          <CheckCircle2 className="h-16 w-16 text-emerald-500 mx-auto" />
          <h1 className="text-4xl font-extrabold tracking-tight">Interview Report Card</h1>
          <p className="text-2xl font-medium">
            Overall Score:{' '}
            <span className="text-primary">
              {data?.session?.overallScore?.toFixed(1) || 'N/A'} / 5
            </span>
          </p>
        </div>

        <div className="space-y-6">
          {data?.session?.interviewResponses?.map((resp: any, i: number) => (
            <Card key={resp.id} className="border-2 shadow-sm">
              <CardHeader className="bg-muted/30 pb-4">
                <CardTitle className="text-lg">Q: {resp.question.promptText}</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div>
                  <h3 className="font-semibold text-muted-foreground mb-2">Your Answer</h3>
                  <p className="p-4 bg-muted/10 rounded-lg text-sm leading-relaxed">
                    {resp.transcript}
                  </p>
                </div>
                <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-2">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-primary">AI Feedback</h3>
                    <span className="font-bold bg-primary text-white px-3 py-1 rounded-full text-sm">
                      Score: {resp.score} / 5
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed">{resp.feedbackNotes}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex justify-center pt-8">
          <Button size="lg" onClick={() => router.push('/interviews')}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  // Map SessionState to OrbState
  let orbState: OrbState = 'idle';
  if (sessionState === 'INTERVIEWER_SPEAKING') orbState = 'speaking';
  if (sessionState === 'USER_TURN') orbState = 'listening';
  if (sessionState === 'PROCESSING') orbState = 'processing';

  return (
    <div className="container mx-auto max-w-3xl px-4 py-12 flex flex-col items-center justify-center min-h-[80vh] space-y-12">
      {/* State Badge */}
      <div className="bg-muted px-4 py-1 rounded-full text-sm font-semibold tracking-widest uppercase text-muted-foreground">
        {sessionState === 'INTERVIEWER_SPEAKING'
          ? 'AI is speaking...'
          : sessionState === 'USER_TURN'
            ? 'Listening...'
            : 'Processing...'}
      </div>

      {/* The AI Orb */}
      <div className="py-12">
        <AIOrb state={orbState} className="scale-150" />
      </div>

      {/* Active Question Context */}
      <div className="text-center space-y-6 max-w-2xl w-full">
        <h2 className="text-2xl font-medium leading-relaxed">"{currentQuestion?.promptText}"</h2>

        {sessionState === 'USER_TURN' && (
          <div className="animate-in slide-in-from-bottom-4 fade-in duration-700 pt-8 space-y-6 w-full">
            <div className="p-4 rounded-xl border border-input bg-muted/10 min-h-[100px] text-left text-sm text-muted-foreground shadow-inner">
              {transcript || (
                <span className="italic opacity-50">Speak now, the AI is listening...</span>
              )}
            </div>

            <Button
              size="lg"
              className="w-full h-16 text-lg rounded-full bg-gradient-to-r from-primary to-indigo-600 hover:from-primary hover:to-indigo-500 shadow-xl hover:shadow-indigo-500/25 transition-all hover:scale-[1.02]"
              onClick={handleDoneAnswering}
              disabled={submitMutation.isPending}
            >
              I'm Done Answering
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
