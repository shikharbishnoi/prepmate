'use client';

import { useEffect, useState, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useAuthStore } from '@web/store/auth-store';
import {
  useInterviewSession,
  useSubmitResponse,
  useCompleteInterview,
} from '@web/hooks/use-interviews';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
  CardFooter,
} from '@web/components/ui/card';
import { Button } from '@web/components/ui/button';
import { Mic, MicOff, CheckCircle2, AlertCircle, Volume2 } from 'lucide-react';
import { Label } from '@web/components/ui/label';

// Type definitions for SpeechRecognition API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function ActiveSessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const { sessionId: rawSessionId } = use(params);
  const sessionId = parseInt(rawSessionId, 10);

  const { data, isLoading } = useInterviewSession(sessionId);
  const submitMutation = useSubmitResponse();
  const completeMutation = useCompleteInterview();

  // Navigation State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  // Speech & Rubric State
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [showRubric, setShowRubric] = useState(false);
  const [selfScore, setSelfScore] = useState<number | null>(null);

  // Feature detection
  const [speechSupported, setSpeechSupported] = useState(true);

  // Recognition ref to persist across renders
  const recognitionRef = useRef<any>(null);
  const lastSpokenRef = useRef<string>('');
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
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
          setTranscript((prev) => {
            // A simple implementation: we just set the transcript.
            // In a robust implementation, we'd handle interim vs final results better.
            return currentTranscript;
          });
        };

        recognition.onerror = (event: any) => {
          console.error('Speech recognition error', event.error);
          if (event.error === 'not-allowed') {
            toast.error('Microphone access denied.');
            setIsRecording(false);
          }
        };

        recognition.onend = () => {
          setIsRecording(false);
        };

        recognitionRef.current = recognition;
      } else {
        setSpeechSupported(false);
      }

      // Force voices to load so TTS doesn't fall back to robotic defaults
      if (window.speechSynthesis) {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.getVoices();
        };
      }
    }
  }, []);

  const sessionQuestions = data?.sessionQuestions || [];

  // TTS Auto-play effect
  const playAudio = (text: string, delay: number = 0, isManual: boolean = false) => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      if (!isManual && lastSpokenRef.current === text) return; // Prevent duplicate auto-plays on re-render

      window.speechSynthesis.cancel(); // Clear any existing queued speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.95; // Slightly slower for better comprehension

      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        // Prioritize specific high-quality voices
        const preferredVoice =
          voices.find((v: any) => v.name === 'Google UK English Female') ||
          voices.find((v: any) => v.name === 'Google US English') ||
          voices.find((v: any) => v.name === 'Daniel') ||
          voices.find((v: any) => v.name === 'Samantha') ||
          voices.find((v: any) => v.name === 'Alex') ||
          voices.find((v: any) => v.lang.startsWith('en') && v.name.includes('Premium')) ||
          voices.find((v: any) => v.lang.startsWith('en'));

        if (preferredVoice) utterance.voice = preferredVoice;
      }

      lastSpokenRef.current = text;

      if (delay > 0) {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
          window.speechSynthesis.speak(utterance);
        }, delay);
      } else {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        window.speechSynthesis.speak(utterance);
      }
    }
  };

  useEffect(() => {
    if (data?.session?.status === 'IN_PROGRESS' && sessionQuestions[currentQuestionIndex]) {
      const textToRead = sessionQuestions[currentQuestionIndex].promptText;
      playAudio(textToRead, 500, false);
    }

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentQuestionIndex, data?.session?.status, sessionQuestions]);

  if (!isAuthenticated) return null;
  if (isLoading) return <div className="p-12 text-center">Loading session...</div>;

  if (!data?.session || data.session.status !== 'IN_PROGRESS') {
    return (
      <div className="p-12 text-center space-y-4">
        <h2 className="text-2xl font-bold">Session Finished or Not Found</h2>
        <Button onClick={() => router.push('/interviews')}>Back to Dashboard</Button>
      </div>
    );
  }

  const currentQuestion = sessionQuestions[currentQuestionIndex];

  if (!currentQuestion) {
    return (
      <div className="p-12 text-center space-y-4">
        <h2 className="text-2xl font-bold">No questions left!</h2>
        <Button onClick={() => handleComplete()}>Complete Session</Button>
      </div>
    );
  }

  const toggleRecording = () => {
    if (!speechSupported || !recognitionRef.current) return;

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
      setShowRubric(true);
    } else {
      // Clear transcript on new recording start
      setTranscript('');
      setSelfScore(null);
      setShowRubric(false);
      try {
        recognitionRef.current.start();
        setIsRecording(true);
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleManualStop = () => {
    setShowRubric(true);
  };

  const handleSubmit = () => {
    if (selfScore === null) {
      toast.error('Please grade your response first.');
      return;
    }

    submitMutation.mutate(
      {
        sessionId,
        interviewQuestionId: currentQuestion.id,
        transcript: transcript || '(No transcript provided)',
        score: selfScore,
      },
      {
        onSuccess: () => {
          setTranscript('');
          setShowRubric(false);
          setSelfScore(null);

          // Advance or Complete
          if (currentQuestionIndex + 1 < sessionQuestions.length) {
            setCurrentQuestionIndex((prev) => prev + 1);
          } else {
            handleComplete();
          }
        },
      },
    );
  };

  const handleComplete = () => {
    completeMutation.mutate(sessionId, {
      onSuccess: (updatedSession) => {
        toast.success(
          `Session Complete! Score: ${updatedSession.overallScore?.toFixed(1) || 'N/A'}`,
        );
        router.push('/interviews');
      },
    });
  };

  // Parse Rubric JSON
  let rubricData: any = {};
  try {
    rubricData =
      typeof currentQuestion.expectedRubric === 'string'
        ? JSON.parse(currentQuestion.expectedRubric)
        : currentQuestion.expectedRubric;
  } catch (e) {}

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center border-b pb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Active Interview</h2>
          <p className="text-muted-foreground text-sm">
            Question {currentQuestionIndex + 1} of {sessionQuestions.length}
          </p>
        </div>
        <div className="text-sm font-semibold px-3 py-1 bg-primary/10 text-primary rounded-full uppercase tracking-wider">
          Tier {currentQuestion.tier}
        </div>
      </div>

      {/* The Prompt */}
      <Card className="border-2 shadow-sm relative overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <div className="flex items-start justify-between gap-4">
            <CardTitle className="text-xl leading-relaxed">{currentQuestion.promptText}</CardTitle>
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 rounded-full text-muted-foreground hover:text-primary"
              onClick={() => playAudio(currentQuestion.promptText, 0, true)}
              title="Replay Audio"
            >
              <Volume2 className="h-5 w-5" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-6 space-y-6">
          {/* Transcript Area */}
          <div className="space-y-2">
            <Label>Your Response</Label>
            {speechSupported ? (
              <div
                className={`
                min-h-[150px] p-4 rounded-xl border-2 transition-colors
                ${isRecording ? 'border-primary ring-4 ring-primary/20 bg-primary/5' : 'border-input bg-muted/20'}
              `}
              >
                {transcript ? (
                  <p className="text-lg whitespace-pre-wrap">{transcript}</p>
                ) : (
                  <p className="text-muted-foreground italic flex items-center gap-2">
                    {isRecording ? (
                      <>
                        Listening
                        <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse"></span>
                      </>
                    ) : (
                      'Click the microphone to start speaking...'
                    )}
                  </p>
                )}
              </div>
            ) : (
              <textarea
                className="flex min-h-[150px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="Speech API not supported in this browser. Type your answer here..."
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
              />
            )}
          </div>

          {/* Controls */}
          <div className="flex justify-center pt-2">
            {speechSupported ? (
              <Button
                size="lg"
                variant={isRecording ? 'destructive' : 'default'}
                className={`rounded-full w-20 h-20 shadow-xl transition-transform ${isRecording ? 'animate-pulse scale-110' : 'hover:scale-105'}`}
                onClick={toggleRecording}
              >
                {isRecording ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
              </Button>
            ) : (
              !showRubric && <Button onClick={handleManualStop}>I'm done typing</Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ADR 002: Self Assessment */}
      {showRubric && (
        <Card className="border-t-4 border-t-amber-500 animate-in slide-in-from-bottom-4 duration-500">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="text-amber-500 h-5 w-5" />
              Evaluation Rubric
            </CardTitle>
            <CardDescription>
              Compare your answer to the rubric below and self-assess your performance.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-amber-50/50 dark:bg-amber-950/20 p-4 rounded-lg space-y-4 text-sm">
              <div>
                <span className="font-bold text-amber-700 dark:text-amber-400">
                  Key Points Required:{' '}
                </span>
                <span className="text-muted-foreground">
                  {rubricData.keyPoints?.join(' • ') || 'N/A'}
                </span>
              </div>
              <div>
                <span className="font-bold text-amber-700 dark:text-amber-400">
                  Common Pitfalls to Avoid:{' '}
                </span>
                <span className="text-muted-foreground">
                  {rubricData.commonPitfalls?.join(' • ') || 'N/A'}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <Label className="text-lg">Grade Yourself (0 to 5)</Label>
              <div className="flex flex-wrap gap-3">
                {[0, 1, 2, 3, 4, 5].map((score) => (
                  <Button
                    key={score}
                    variant={selfScore === score ? 'default' : 'outline'}
                    className={`w-14 h-14 text-xl rounded-xl ${selfScore === score ? 'ring-2 ring-offset-2 ring-primary' : ''}`}
                    onClick={() => setSelfScore(score)}
                  >
                    {score}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
          <CardFooter className="bg-muted/30 pt-6">
            <Button
              className="w-full text-lg h-12"
              disabled={selfScore === null || submitMutation.isPending}
              onClick={handleSubmit}
            >
              {submitMutation.isPending ? 'Submitting...' : 'Submit & Continue'}
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
