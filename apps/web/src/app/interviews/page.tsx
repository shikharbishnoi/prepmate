'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useAuthStore } from '@web/store/auth-store';
import { useSkills } from '@web/hooks/use-study';
import { useStartInterview } from '@web/hooks/use-interviews';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@web/components/ui/card';
import { Button } from '@web/components/ui/button';
import { Label } from '@web/components/ui/label';
import { Mic } from 'lucide-react';

export default function InterviewSetupDashboard() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  const { data: skills, isLoading } = useSkills();
  const startMutation = useStartInterview();
  const [selectedSkillId, setSelectedSkillId] = useState<number | null>(null);

  if (!isAuthenticated) return null;

  const handleStart = (mode: 'self' | 'simulator') => {
    if (!selectedSkillId) return;

    startMutation.mutate([selectedSkillId], {
      onSuccess: (data) => {
        toast.success(`Mock Interview Started in ${mode} mode!`);
        if (mode === 'simulator') {
          router.push(`/simulator/${data.sessionId}`);
        } else {
          router.push(`/interviews/${data.sessionId}`);
        }
      },
      onError: () => {
        toast.error('Failed to start interview. Try again.');
      },
    });
  };

  return (
    <div className="container mx-auto max-w-4xl px-4 py-12 space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight">Mock Interview Simulator</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Practice your verbal communication and technical articulation. Speak your answers out loud
          and get instant feedback against standardized rubrics.
        </p>
      </div>

      <Card className="max-w-xl mx-auto border-2 border-primary/20 shadow-lg">
        <CardHeader>
          <CardTitle>Select a Target Skill</CardTitle>
          <CardDescription>What would you like to interview for today?</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading skills...</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {skills?.map((skill: any) => (
                <div
                  key={skill.id}
                  className={`
                    cursor-pointer p-4 rounded-xl border-2 transition-all 
                    ${
                      selectedSkillId === skill.id
                        ? 'border-primary bg-primary/10 scale-[1.02]'
                        : 'border-border hover:border-primary/50 hover:bg-muted'
                    }
                  `}
                  onClick={() => setSelectedSkillId(skill.id)}
                >
                  <h3 className="font-semibold">{skill.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1">Mock questions available</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
        <CardFooter className="pt-6 border-t bg-muted/20 flex flex-col gap-3">
          <Button
            className="w-full text-lg h-14 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-md transition-all hover:scale-[1.02]"
            size="lg"
            disabled={!selectedSkillId || startMutation.isPending}
            onClick={() => handleStart('simulator')}
          >
            <Mic className="mr-2 h-5 w-5" />
            {startMutation.isPending ? 'Preparing Session...' : 'Start Premium AI Simulator'}
          </Button>
          <Button
            className="w-full text-base h-12"
            variant="outline"
            disabled={!selectedSkillId || startMutation.isPending}
            onClick={() => handleStart('self')}
          >
            Start Self-Assessment (Manual)
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
