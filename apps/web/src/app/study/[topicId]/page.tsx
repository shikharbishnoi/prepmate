'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useAuthStore } from '@web/store/auth-store';
import { useDueTopics, useSubmitReview } from '@web/hooks/use-study';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@web/components/ui/card';
import { Button } from '@web/components/ui/button';

export default function FlashcardPage({ params }: { params: Promise<{ topicId: string }> }) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const { topicId: rawTopicId } = use(params);
  const topicId = parseInt(rawTopicId, 10);
  const { data: dueTopics, isLoading } = useDueTopics();
  const submitReviewMutation = useSubmitReview();

  const [isRevealed, setIsRevealed] = useState(false);

  // Find the exact item for this topic from the cached due list
  const currentItem = dueTopics?.find((item: any) => item.topicId === topicId);

  if (!isAuthenticated) return null;

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading flashcard...</div>;
  }

  if (!currentItem) {
    return (
      <div className="p-8 text-center flex flex-col items-center">
        <h2 className="text-2xl font-bold mb-4">No due item found</h2>
        <p className="text-muted-foreground mb-6">
          You might have already completed this topic, or it's not due yet.
        </p>
        <Button onClick={() => router.push('/study')}>Back to Dashboard</Button>
      </div>
    );
  }

  // Safely extract the payload from the first item of the topic
  const firstItem = currentItem.topic?.items?.[0];
  const payload = firstItem?.contentPayload || {};

  const handleGrade = (grade: number) => {
    submitReviewMutation.mutate(
      { topicId, grade },
      {
        onSuccess: () => {
          toast.success('Review submitted successfully!');
          router.push('/study');
        },
        onError: () => {
          toast.error('Failed to submit review.');
        },
      },
    );
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-12 flex flex-col items-center">
      <Card className="w-full shadow-lg min-h-[400px] flex flex-col">
        <CardHeader className="text-center border-b pb-6">
          <CardTitle className="text-sm text-muted-foreground uppercase tracking-wider font-semibold">
            {currentItem.topic?.title || 'Study Review'}
          </CardTitle>
        </CardHeader>

        <CardContent className="flex-1 flex flex-col items-center justify-center p-8 space-y-8">
          <div className="text-center space-y-4 w-full">
            <h2 className="text-2xl font-semibold leading-relaxed">
              {payload.question || payload.prompt || 'No question provided.'}
            </h2>
          </div>

          {isRevealed && (
            <div className="w-full pt-8 mt-4 border-t border-dashed animate-in fade-in duration-500">
              <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase">
                Expected Output
              </h3>
              <p className="text-lg leading-relaxed bg-muted/50 p-6 rounded-md">
                {payload.explanation || payload.expectedOutput || 'No explanation provided.'}
              </p>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col border-t bg-muted/20 p-6">
          {!isRevealed ? (
            <Button size="lg" className="w-full max-w-sm" onClick={() => setIsRevealed(true)}>
              Reveal Answer
            </Button>
          ) : (
            <div className="w-full space-y-4">
              <p className="text-center text-sm font-medium text-muted-foreground">
                How well did you recall this?
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                <Button
                  variant="destructive"
                  onClick={() => handleGrade(0)}
                  disabled={submitReviewMutation.isPending}
                >
                  Fail (0)
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => handleGrade(3)}
                  disabled={submitReviewMutation.isPending}
                >
                  Hard (3)
                </Button>
                <Button
                  variant="default"
                  className="bg-blue-600 hover:bg-blue-700"
                  onClick={() => handleGrade(4)}
                  disabled={submitReviewMutation.isPending}
                >
                  Good (4)
                </Button>
                <Button
                  variant="default"
                  className="bg-green-600 hover:bg-green-700"
                  onClick={() => handleGrade(5)}
                  disabled={submitReviewMutation.isPending}
                >
                  Easy (5)
                </Button>
              </div>
            </div>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
