'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { toast } from 'sonner';
import { useAuthStore } from '@web/store/auth-store';
import { useTopic } from '@web/hooks/use-topic';
import { useEnroll } from '@web/hooks/use-study';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
  CardDescription,
} from '@web/components/ui/card';
import { Button } from '@web/components/ui/button';
import { Checkbox } from '@web/components/ui/checkbox';
import { Label } from '@web/components/ui/label';

export default function LearnPage({ params }: { params: Promise<{ topicId: string }> }) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const { topicId: rawTopicId } = use(params);
  const topicId = parseInt(rawTopicId, 10);

  const { data: topic, isLoading } = useTopic(topicId);
  const enrollMutation = useEnroll();

  // Sandbox state
  const [revealedItems, setRevealedItems] = useState<Record<number, boolean>>({});
  const [completedItems, setCompletedItems] = useState<Record<number, boolean>>({});

  if (!isAuthenticated) return null;
  if (isLoading)
    return <div className="p-8 text-center text-muted-foreground">Loading lesson...</div>;
  if (!topic) return <div className="p-8 text-center">Topic not found.</div>;

  const practicalItems = topic.items?.filter((item: any) => item.type === 'PRACTICAL') || [];

  const handleEnrollAndComplete = () => {
    enrollMutation.mutate(topicId, {
      onSuccess: () => {
        toast.success('Lesson completed! Added to your Spaced Repetition queue.');
        router.push('/study');
      },
      onError: (err: any) => {
        // If already enrolled, the API throws ConflictException. We can just gracefully route them back.
        if (err?.response?.status === 409) {
          toast.success('You are already enrolled! Added to your queue.');
          router.push('/study');
        } else {
          toast.error('Failed to enroll.');
        }
      },
    });
  };

  const allPracticalItemsCompleted =
    practicalItems.length === 0 || practicalItems.every((item: any) => completedItems[item.id]);

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 space-y-12">
      {/* Header */}
      <header className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Curriculum</span>
          <span>&gt;</span>
          <span>{topic.title}</span>
        </div>
        <div className="flex items-center justify-between">
          <h1 className="text-4xl font-extrabold tracking-tight">{topic.title}</h1>
          <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold uppercase tracking-wider">
            Tier {topic.difficultyTier}
          </span>
        </div>
        <p className="text-lg text-muted-foreground">{topic.description}</p>
      </header>

      {/* Lesson Reader */}
      <section className="bg-card text-card-foreground border rounded-xl shadow-sm overflow-hidden">
        <div className="p-8">
          <article className="prose prose-slate dark:prose-invert max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {topic.lessonText || '*No lesson content provided for this topic.*'}
            </ReactMarkdown>
          </article>
        </div>
      </section>

      {/* Practical Sandbox */}
      {practicalItems.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-bold tracking-tight border-b pb-4">Practical Exercises</h2>
          <div className="space-y-8">
            {practicalItems.map((item: any, index: number) => {
              const payload = item.contentPayload || {};
              const isRevealed = revealedItems[item.id];
              const isCompleted = completedItems[item.id];

              return (
                <Card
                  key={item.id}
                  className={
                    isCompleted ? 'border-green-500/50 bg-green-50/50 dark:bg-green-950/10' : ''
                  }
                >
                  <CardHeader>
                    <CardTitle className="text-lg">Exercise {index + 1}</CardTitle>
                    <CardDescription>{payload.prompt || 'Complete the exercise.'}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Scratchpad */}
                    <div className="space-y-2">
                      <Label htmlFor={`scratchpad-${item.id}`}>
                        Your Scratchpad (Code / Notes)
                      </Label>
                      <textarea
                        id={`scratchpad-${item.id}`}
                        className="flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 font-mono"
                        placeholder="// Try writing your solution here..."
                      />
                    </div>

                    {/* Solution Reveal */}
                    {!isRevealed ? (
                      <Button
                        variant="outline"
                        onClick={() => setRevealedItems((prev) => ({ ...prev, [item.id]: true }))}
                      >
                        Compare Solution
                      </Button>
                    ) : (
                      <div className="pt-4 border-t space-y-6 animate-in fade-in duration-500">
                        <div>
                          <h4 className="text-sm font-semibold text-muted-foreground uppercase mb-2">
                            Expected Output
                          </h4>
                          <div className="bg-muted p-4 rounded-md text-sm font-mono whitespace-pre-wrap">
                            {payload.expectedOutput ||
                              payload.explanation ||
                              'No expected output provided.'}
                          </div>
                        </div>

                        {/* Self-Assessment */}
                        <div className="flex items-center space-x-3 bg-card border rounded-lg p-4">
                          <Checkbox
                            id={`completed-${item.id}`}
                            checked={isCompleted || false}
                            onCheckedChange={(checked) =>
                              setCompletedItems((prev) => ({
                                ...prev,
                                [item.id]: checked === true,
                              }))
                            }
                          />
                          <div className="space-y-1 leading-none">
                            <Label
                              htmlFor={`completed-${item.id}`}
                              className="font-medium cursor-pointer"
                            >
                              I understand the solution.
                            </Label>
                            <p className="text-sm text-muted-foreground">
                              Marking this helps the system track your active practice.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Completion Action */}
      <section className="pt-8 flex justify-center pb-24">
        <Button
          size="lg"
          className="w-full md:w-auto text-lg px-8 py-6"
          disabled={!allPracticalItemsCompleted || enrollMutation.isPending}
          onClick={handleEnrollAndComplete}
        >
          {enrollMutation.isPending
            ? 'Processing...'
            : 'Complete Lesson & Add to Spaced Repetition'}
        </Button>
      </section>

      {!allPracticalItemsCompleted && (
        <p className="text-center text-sm text-muted-foreground -mt-8">
          You must complete all practical exercises above before continuing.
        </p>
      )}
    </div>
  );
}
