'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useAuthStore } from '@web/store/auth-store';
import { useDueTopics, useSkills, useTopics, useEnroll } from '@web/hooks/use-study';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@web/components/ui/card';
import { Button } from '@web/components/ui/button';

export default function StudyDashboard() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  const { data: dueTopics, isLoading: loadingDue } = useDueTopics();
  const { data: skills, isLoading: loadingSkills } = useSkills();
  const enrollMutation = useEnroll();

  const [selectedSkillId, setSelectedSkillId] = useState<number | null>(null);
  const { data: topics, isLoading: loadingTopics } = useTopics(selectedSkillId);

  const handleEnroll = (topicId: number) => {
    enrollMutation.mutate(topicId, {
      onSuccess: () => toast.success('Successfully enrolled!'),
      onError: () => toast.error('Failed to enroll. You may already be enrolled.'),
    });
  };

  if (!isAuthenticated) return null;

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 space-y-12">
      {/* Due Today Section */}
      <section>
        <h2 className="text-3xl font-bold tracking-tight mb-6">Due Today</h2>

        {loadingDue ? (
          <p className="text-muted-foreground">Loading your study queue...</p>
        ) : dueTopics?.length === 0 ? (
          <Card className="bg-muted/50 border-dashed">
            <CardContent className="flex flex-col items-center justify-center h-40">
              <p className="text-lg font-medium">You're all caught up!</p>
              <p className="text-sm text-muted-foreground">
                Enroll in new topics below to keep learning.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dueTopics?.map((item: any) => (
              <Card key={item.id} className="flex flex-col">
                <CardHeader>
                  <CardTitle>{item.topic?.title}</CardTitle>
                  <CardDescription>{item.topic?.description || 'Practical Topic'}</CardDescription>
                </CardHeader>
                <CardFooter className="mt-auto pt-4">
                  <Button className="w-full" onClick={() => router.push(`/study/${item.topicId}`)}>
                    Start Review
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Curriculum Section */}
      <section>
        <h2 className="text-3xl font-bold tracking-tight mb-6">Curriculum</h2>
        <div className="flex flex-col md:flex-row gap-8">
          {/* Skills Sidebar */}
          <div className="w-full md:w-1/3 space-y-2">
            <h3 className="text-xl font-semibold mb-4">Skills</h3>
            {loadingSkills ? (
              <p className="text-sm text-muted-foreground">Loading skills...</p>
            ) : (
              skills?.map((skill: any) => (
                <Button
                  key={skill.id}
                  variant={selectedSkillId === skill.id ? 'default' : 'outline'}
                  className="w-full justify-start"
                  onClick={() => setSelectedSkillId(skill.id)}
                >
                  {skill.name}
                </Button>
              ))
            )}
          </div>

          {/* Topics List */}
          <div className="w-full md:w-2/3">
            <h3 className="text-xl font-semibold mb-4">Topics</h3>
            {!selectedSkillId ? (
              <p className="text-muted-foreground text-sm">Select a skill to view its topics.</p>
            ) : loadingTopics ? (
              <p className="text-sm text-muted-foreground">Loading topics...</p>
            ) : topics?.length === 0 ? (
              <p className="text-sm text-muted-foreground">No topics found for this skill.</p>
            ) : (
              <div className="space-y-4">
                {topics?.map((topic: any) => (
                  <Card key={topic.id}>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <div>
                        <CardTitle className="text-lg">{topic.title}</CardTitle>
                        <CardDescription>{topic.description}</CardDescription>
                      </div>
                      <Button
                        variant="secondary"
                        onClick={() => handleEnroll(topic.id)}
                        disabled={enrollMutation.isPending}
                      >
                        Enroll
                      </Button>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
