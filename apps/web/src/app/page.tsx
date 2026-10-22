'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getDashboardMetrics } from '@web/actions/dashboard';
import type { DashboardMetrics } from '@web/actions/dashboard';
import { useAuthStore } from '@web/store/auth-store';
import { ContinueLesson } from '@web/components/dashboard/continue-lesson';
import { DashboardHero } from '@web/components/dashboard/dashboard-hero';
import { EnrolledSkills } from '@web/components/dashboard/enrolled-skills';
import { MetricGrid } from '@web/components/dashboard/metric-grid';
import { SiteHeader } from '@web/components/dashboard/site-header';
import { WorkspacePanel } from '@web/components/dashboard/workspace-panel';

export default function DashboardPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);

  const [data, setData] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  // Auth guard: redirect unauthenticated users to login
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  // Fetch dashboard data once authenticated
  useEffect(() => {
    if (!isAuthenticated || !token) return;

    // Decode userId from JWT payload
    let userId = 1;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      userId = payload.sub ?? 1;
    } catch {
      // Fallback to user store id
      userId = user?.id ?? 1;
    }

    setLoading(true);
    getDashboardMetrics(userId)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isAuthenticated, token, user?.id]);

  if (!isAuthenticated) return null;

  if (loading || !data) {
    return (
      <div className="min-h-dvh bg-background text-foreground">
        <SiteHeader />
        <main className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-6 px-4 py-24 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-3 text-muted-foreground">
            <div className="size-8 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary" />
            <p className="text-sm">Loading your dashboard…</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <DashboardHero user={data.user} dueReviewCount={data.dueReviewCount} />
        <MetricGrid metrics={data.metrics} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
          <WorkspacePanel studyQueue={data.studyQueue} interviewSessions={data.interviewSessions} />
          <aside aria-label="Skills and lessons" className="flex flex-col gap-6">
            <EnrolledSkills skillTracks={data.skillTracks} />
            <ContinueLesson nextLesson={data.nextLesson} />
          </aside>
        </div>
      </main>
    </div>
  );
}
