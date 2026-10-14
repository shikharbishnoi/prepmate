import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { buttonVariants } from '@web/components/ui/button';
import { ThemeToggle } from '@web/components/ui/theme-toggle';
import { InterviewSetupForm } from '@web/components/interview-setup/interview-setup-form';
import { prisma } from '@web/lib/prisma';

export default async function InterviewsPage() {
  const skills = await prisma.skill.findMany({
    orderBy: { id: 'asc' },
    select: { id: true, name: true, slug: true, icon: true, level: true },
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 pt-6 md:px-6">
        <Link
          href="/"
          className={buttonVariants({ variant: 'ghost', className: 'gap-2 text-muted-foreground' })}
        >
          <ArrowLeft aria-hidden="true" />
          Back to Dashboard
        </Link>
        <ThemeToggle />
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 pt-12 pb-24 md:px-6 md:pt-16">
        <div className="mb-10 flex flex-col gap-3">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            New Session
          </p>
          <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
            Configure Interview Session
          </h1>
          <p className="max-w-xl text-pretty leading-relaxed text-muted-foreground">
            Set your target skill and difficulty parameters before entering the simulator.
          </p>
        </div>

        <InterviewSetupForm skills={skills} />
      </main>
    </div>
  );
}
