import { getDashboardMetrics } from '@web/actions/dashboard';
import { ContinueLesson } from '@web/components/dashboard/continue-lesson';
import { DashboardHero } from '@web/components/dashboard/dashboard-hero';
import { EnrolledSkills } from '@web/components/dashboard/enrolled-skills';
import { MetricGrid } from '@web/components/dashboard/metric-grid';
import { SiteHeader } from '@web/components/dashboard/site-header';
import { WorkspacePanel } from '@web/components/dashboard/workspace-panel';

export default async function DashboardPage() {
  // Temporary hardcoded active user ID until session provider is connected
  const userId = 1;
  const data = await getDashboardMetrics(userId);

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
