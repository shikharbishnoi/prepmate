'use client';

import { useEffect, useState, useRef, use, useCallback } from 'react';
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
import { AIOrb, OrbState, AIOrbHandle } from '@web/components/ui/ai-orb';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { HeaderBar } from '@web/components/simulator/header-bar';
import { InterviewerPanel } from '@web/components/simulator/interviewer-panel';
import { CandidatePanel } from '@web/components/simulator/candidate-panel';

type SessionState = 'INTERVIEWER_SPEAKING' | 'USER_TURN' | 'PROCESSING' | 'COMPLETED';

// Prioritized keyword list ordered by voice quality (best first).
// Each keyword is matched case-insensitively against the voice name.
const PREFERRED_VOICE_KEYWORDS = [
  'Google UK English Female', // Chrome neural voice — best quality
  'Google US English', // Chrome neural voice — runner-up
  'Samantha', // macOS premium female voice
  'Karen', // macOS premium Australian English
  'Moira', // macOS premium Irish English
  'Victoria', // macOS female voice
  'Zira', // Windows modern female voice
  'Premium', // Catch-all for OS "Premium" tagged voices
  'Female', // Any female voice
];

/**
 * Select the best available TTS voice by walking a prioritized keyword list.
 * Falls back to the browser's default voice or the first English voice available.
 */
const getBestVoice = (voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice => {
  // Walk the priority list — first match wins
  for (const keyword of PREFERRED_VOICE_KEYWORDS) {
    const match = voices.find(
      (v) => v.name.toLowerCase().includes(keyword.toLowerCase()) && v.lang.startsWith('en'),
    );
    if (match) return match;
  }

  // Fallback: default voice, or first English voice, or first voice available
  return voices.find((v) => v.default) || voices.find((v) => v.lang.startsWith('en')) || voices[0];
};

export default function SimulatorPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const token = useAuthStore((state) => state.token);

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
  const [ttsEngine, setTtsEngine] = useState<'neural' | 'native'>('neural');

  // Session Timer
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (sessionState === 'COMPLETED' || data?.session?.status === 'COMPLETED') return;
    const interval = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [sessionState, data?.session?.status]);

  // Transcript: final accumulated text (only finalized results)
  const [transcript, setTranscript] = useState('');
  // Mirror transcript in a ref so submission handler never reads stale closure
  const transcriptRef = useRef('');
  // Interim (in-progress) speech shown to user but not persisted
  const [interimText, setInterimText] = useState('');

  // Refs for Mic and TTS
  const recognitionRef = useRef<any>(null);
  const userFinishedRef = useRef<boolean>(false);
  const lastSpokenRef = useRef<string>('');
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const micRestartTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const cloudPulseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentAudioRef = useRef<HTMLAudioElement | AudioBufferSourceNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastEngineRef = useRef<'neural' | 'native'>('neural');

  // Imperative orb controls
  const orbRef = useRef<AIOrbHandle>(null);

  const sessionQuestions = data?.sessionQuestions || [];
  const currentQuestion = sessionQuestions[currentQuestionIndex];

  // Keep transcriptRef in sync with transcript state
  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  // ─── Effect 1: Initialize SpeechRecognition ONCE on mount ───────────
  // Empty dependency array — this never tears down during the session.
  // Only the unmount cleanup runs, which releases mic hardware via abort().
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      // Functional state update — closure never reads `transcript`,
      // so it can never be stale. Final results are appended; interim shown live.
      recognition.onresult = (event: any) => {
        let finalChunk = '';
        let interimChunk = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const text = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalChunk += text;
          } else {
            interimChunk += text;
          }
        }

        if (finalChunk) {
          setTranscript((prev) => (prev ? prev + ' ' + finalChunk.trim() : finalChunk.trim()));
          setInterimText('');
        } else {
          setInterimText(interimChunk);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        if (event.error === 'not-allowed' || event.error === 'aborted') {
          // Permanently break the restart loop on fatal errors
          userFinishedRef.current = true;
          if (event.error === 'not-allowed') {
            toast.error('Microphone access denied.');
          }
        }
      };

      // Debounced restart — 300ms breather prevents CPU-locking tight loops
      recognition.onend = () => {
        if (!userFinishedRef.current) {
          micRestartTimeoutRef.current = setTimeout(() => {
            if (!userFinishedRef.current) {
              try {
                recognition.start();
              } catch (e) {
                console.error('Failed to restart recognition', e);
              }
            }
          }, 300);
        }
      };

      recognitionRef.current = recognition;
    }

    // Initialize TTS voices
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }

    // Cleanup: release mic hardware on unmount
    return () => {
      if (micRestartTimeoutRef.current) clearTimeout(micRestartTimeoutRef.current);
      if (recognitionRef.current) {
        userFinishedRef.current = true;
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
    };
  }, []);

  // ─── Effect 2: Mic start/stop lifecycle — watches ONLY sessionState ─
  // This is the SOLE controller of recognition.start() and abort().
  // The TTS effect does NOT touch the mic at all.
  useEffect(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;

    if (sessionState === 'USER_TURN') {
      userFinishedRef.current = false;
      try {
        recognition.start();
      } catch (e) {
        // Already started — safe to ignore
        console.error('Mic start error (likely already running)', e);
      }
    } else {
      // Any state other than USER_TURN → stop the mic
      if (micRestartTimeoutRef.current) clearTimeout(micRestartTimeoutRef.current);
      userFinishedRef.current = true;
      try {
        recognition.abort();
      } catch (e) {}
    }
  }, [sessionState]);

  // ─── Effect 3: Handle Question Change → Trigger TTS ─────────────────
  // This effect ONLY manages TTS. It does NOT touch the mic.
  useEffect(() => {
    if (sessionState === 'COMPLETED') return;

    if (data?.session?.status === 'IN_PROGRESS' && currentQuestion) {
      const textToRead = currentQuestion.promptText;

      // Reset state for the new question
      setSessionState('INTERVIEWER_SPEAKING');
      setTranscript('');
      setInterimText('');

      if (typeof window === 'undefined') return;

      // Prevent duplicate reads if the exact same question & same engine is active
      if (lastSpokenRef.current === textToRead && lastEngineRef.current === ttsEngine) {
        return;
      }

      // If we are switching mid-speech or asking a new question, clean up any active audio
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (currentAudioRef.current) {
        if ('pause' in currentAudioRef.current) {
          currentAudioRef.current.pause();
          currentAudioRef.current.src = '';
        } else {
          try {
            currentAudioRef.current.stop();
          } catch (e) {}
          currentAudioRef.current.disconnect();
        }
      }
      if (cloudPulseTimerRef.current) {
        clearTimeout(cloudPulseTimerRef.current);
      }
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        orbRef.current?.setAmplitude(0);
      }

      // ─── Native Browser TTS ───
      const playNativeTts = (text: string) => {
        if (!window.speechSynthesis) return;
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.rate = 0.95;

        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          utterance.voice = getBestVoice(voices);
        }

        utterance.onboundary = (event) => {
          if (event.name === 'word') {
            orbRef.current?.setAmplitude(180);
            if (cloudPulseTimerRef.current) clearTimeout(cloudPulseTimerRef.current);
            cloudPulseTimerRef.current = setTimeout(() => {
              orbRef.current?.setAmplitude(0);
            }, 100);
          }
        };

        utterance.onend = () => {
          if (cloudPulseTimerRef.current) clearTimeout(cloudPulseTimerRef.current);
          orbRef.current?.setAmplitude(0);
          setSessionState('USER_TURN');
        };

        utterance.onerror = () => {
          if (cloudPulseTimerRef.current) clearTimeout(cloudPulseTimerRef.current);
          orbRef.current?.setAmplitude(0);
        };

        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
          window.speechSynthesis.speak(utterance);
        }, 500);
      };

      // ─── Neural Server TTS (Audio Stream) ───
      const playNeuralTts = async (text: string) => {
        let activeUrl: string | null = null;
        try {
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
          const response = await fetch(`${apiUrl}/interviews/tts`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ text }),
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error('Neural TTS endpoint error:', response.status, errorText);
            throw new Error(`Neural TTS request failed: ${response.status}`);
          }

          const arrayBuffer = await response.arrayBuffer();

          // Singleton AudioContext and Analyser
          if (!audioCtxRef.current) {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            const ctx = new AudioContextClass();
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            analyser.connect(ctx.destination);

            audioCtxRef.current = ctx;
            analyserRef.current = analyser;
          }

          const ctx = audioCtxRef.current;
          const analyser = analyserRef.current!;

          // Decode raw audio bytes into an AudioBuffer (bypasses ALL Chromium HTMLAudioElement/CORS bugs)
          const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(analyser);

          currentAudioRef.current = source;

          const startAnalyzerLoop = () => {
            if (!analyserRef.current) return;
            if (rafRef.current) cancelAnimationFrame(rafRef.current); // Hard-reset loop

            const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);

            const update = () => {
              analyserRef.current!.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i];
              }
              const average = sum / dataArray.length;
              orbRef.current?.setAmplitude(average);

              rafRef.current = requestAnimationFrame(update);
            };
            update();
          };

          const stopAnalyzerLoop = () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            orbRef.current?.setAmplitude(0);
          };

          source.onended = () => {
            stopAnalyzerLoop();
            source.disconnect();
            setSessionState('USER_TURN');
          };

          // Resume context if suspended
          if (ctx.state === 'suspended') {
            await ctx.resume();
          }

          startAnalyzerLoop();
          source.start(0);
        } catch (error) {
          console.warn('Neural TTS failed, falling back to Native TTS:', error);
          if (cloudPulseTimerRef.current) clearTimeout(cloudPulseTimerRef.current);
          playNativeTts(text);
        }
      };

      lastSpokenRef.current = textToRead;
      lastEngineRef.current = ttsEngine;

      // Decide which engine to trigger
      if (ttsEngine === 'neural') {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => playNeuralTts(textToRead), 500);
      } else {
        playNativeTts(textToRead);
      }
    }

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (cloudPulseTimerRef.current) clearTimeout(cloudPulseTimerRef.current);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentQuestionIndex, data?.session?.status, currentQuestion, ttsEngine, token]);

  // ─── Unmount Cleanup: Release Singleton Audio ────────────────────────
  useEffect(() => {
    return () => {
      if (currentAudioRef.current) {
        if ('pause' in currentAudioRef.current) {
          currentAudioRef.current.pause();
          currentAudioRef.current.src = '';
        } else {
          try {
            currentAudioRef.current.stop();
          } catch (e) {}
          currentAudioRef.current.disconnect();
        }
      }
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // ─── Handlers ───────────────────────────────────────────────────────
  const handleDoneAnswering = useCallback(() => {
    // 1. Transition to PROCESSING — Effect 2 will abort the mic
    setSessionState('PROCESSING');

    // 2. Submit using ref to avoid stale closure
    const finalTranscript = transcriptRef.current;
    submitMutation.mutate(
      {
        sessionId,
        interviewQuestionId: currentQuestion.id,
        transcript: finalTranscript || '(No transcript provided)',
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
  }, [sessionId, currentQuestion, currentQuestionIndex, sessionQuestions.length, submitMutation]);

  const handleSkip = useCallback(() => {
    setSessionState('PROCESSING');
    submitMutation.mutate(
      {
        sessionId,
        interviewQuestionId: currentQuestion.id,
        transcript: '(Skipped)',
      },
      {
        onSuccess: () => {
          if (currentQuestionIndex + 1 < sessionQuestions.length) {
            setCurrentQuestionIndex((prev) => prev + 1);
          } else {
            triggerFinalEvaluation();
          }
        },
        onError: () => {
          toast.error('Failed to skip question.');
          setSessionState('USER_TURN');
        },
      },
    );
  }, [sessionId, currentQuestion, currentQuestionIndex, sessionQuestions.length, submitMutation]);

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

  if (!sessionQuestions || sessionQuestions.length === 0) {
    return (
      <div className="container max-w-xl mx-auto py-24 text-center space-y-6">
        <h2 className="text-2xl font-bold">No Questions Found</h2>
        <p className="text-muted-foreground leading-relaxed">
          No interview questions were found for this session. Please select another track or
          re-launch the interview.
        </p>
        <Button onClick={() => router.push('/interviews')}>Back to Interview Setup</Button>
      </div>
    );
  }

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
          <CheckCircle2 className="h-16 w-16 text-primary mx-auto" />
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
                    <span className="font-bold bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm">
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

  // Combine final transcript + live interim text for display
  const displayTranscript = interimText
    ? transcript + (transcript ? ' ' : '') + interimText
    : transcript;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-background">
      <HeaderBar
        elapsedSeconds={elapsedSeconds}
        currentQuestionIndex={currentQuestionIndex}
        totalQuestions={sessionQuestions.length}
        onEndInterview={triggerFinalEvaluation}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col p-4 md:p-6">
        <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
          <InterviewerPanel
            promptText={currentQuestion?.promptText || ''}
            difficulty={
              currentQuestion?.tier === 1 ? 'Easy' : currentQuestion?.tier === 3 ? 'Hard' : 'Medium'
            }
            category={data?.session?.skill?.name || 'Technical'}
            voiceEngine={ttsEngine}
            onVoiceEngineChange={setTtsEngine}
            isSpeaking={sessionState === 'INTERVIEWER_SPEAKING'}
            orbSlot={<AIOrb ref={orbRef} state={orbState} className="scale-125 md:scale-150" />}
          />
          <CandidatePanel
            transcript={transcript}
            interimText={interimText}
            sessionState={sessionState}
            handleSubmit={handleDoneAnswering}
            handleSkip={handleSkip}
            isSubmitting={submitMutation.isPending}
            onTypedAnswerChange={(text) => {
              setTranscript(text);
              transcriptRef.current = text;
            }}
          />
        </div>
      </main>
    </div>
  );
}
