import type { ReactNode } from 'react';

type SetupSectionProps = {
  step: string;
  title: string;
  description: string;
  children: ReactNode;
};

export function SetupSection({ step, title, description, children }: SetupSectionProps) {
  const headingId = `section-${step}`;

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-border bg-card p-6 text-card-foreground md:p-8"
    >
      <div className="mb-6 flex items-start gap-4">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted font-mono text-xs text-muted-foreground">
          {step}
        </span>
        <div className="flex flex-col gap-1">
          <h2 id={headingId} className="text-base font-semibold tracking-tight">
            {title}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
