'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  ClipboardCheck,
  Code2,
  Info,
  Loader2,
  Search,
} from 'lucide-react';
import { Button } from '@web/components/ui/button';
import { startInterviewSession } from '@web/actions/interview';
import { OptionCard } from './option-card';
import { SetupSection } from './setup-section';

// ---------------------------------------------------------------------------
// Static option data (tiers, focuses, modes stay static — not from DB)
// ---------------------------------------------------------------------------
type StaticOption = {
  value: string;
  title: string;
  description: string;
  meta?: string;
  icon?: React.ComponentType<{ className?: string }>;
};

const tiers: StaticOption[] = [
  { value: 'easy', meta: 'Tier 1', title: 'Easy', description: 'Core concepts and definitions.' },
  {
    value: 'medium',
    meta: 'Tier 2',
    title: 'Medium',
    description: 'Applied problems and design trade-offs.',
  },
  {
    value: 'hard',
    meta: 'Tier 3',
    title: 'Hard',
    description: 'Complex scenarios and edge cases.',
  },
];

const focuses: StaticOption[] = [
  {
    value: 'conceptual',
    title: 'Conceptual',
    description: 'Theory & architecture. Explain the why behind decisions.',
    icon: BookOpen,
  },
  {
    value: 'practical',
    title: 'Practical',
    description: 'Code & execution. Walk through implementation details.',
    icon: Code2,
  },
];

const modes: StaticOption[] = [
  {
    value: 'voice',
    meta: 'Recommended',
    title: 'AI Voice Simulator',
    description:
      'Real-time voice conversation with the AI Orb. Adaptive follow-ups based on your answers.',
    icon: Bot,
  },
  {
    value: 'text',
    meta: 'Text-based',
    title: 'Self-Assessment',
    description:
      'Manual pacing with standardized grading rubrics. Review and score at your own speed.',
    icon: ClipboardCheck,
  },
];

// ---------------------------------------------------------------------------
// Props — real DB skills passed in from the async Server Component
// ---------------------------------------------------------------------------
export type SkillRow = {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
  level: string | null;
};

export interface InterviewSetupFormProps {
  skills: SkillRow[];
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
const SKILLS_PER_PAGE = 6;

export function InterviewSetupForm({ skills }: InterviewSetupFormProps) {
  const [isPending, startTransition] = useTransition();

  const [selectedSkillId, setSelectedSkillId] = useState<number>(skills[0]?.id ?? 0);
  const [tier, setTier] = useState('medium');
  const [focus, setFocus] = useState<'conceptual' | 'practical'>('conceptual');
  const [mode, setMode] = useState<'voice' | 'text'>('voice');
  const [skillQuery, setSkillQuery] = useState('');
  const [skillPage, setSkillPage] = useState(1);

  // Filter skills by search query
  const filteredSkills = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    if (!q) return skills;
    return skills.filter(
      (s) => s.name.toLowerCase().includes(q) || (s.level ?? '').toLowerCase().includes(q),
    );
  }, [skills, skillQuery]);

  const pageCount = Math.ceil(filteredSkills.length / SKILLS_PER_PAGE);
  const visibleSkills = filteredSkills.slice(
    (skillPage - 1) * SKILLS_PER_PAGE,
    skillPage * SKILLS_PER_PAGE,
  );

  function handleSkillQueryChange(value: string) {
    setSkillQuery(value);
    setSkillPage(1);
  }

  // Build summary badges
  const selectedSkillName = skills.find((s) => s.id === selectedSkillId)?.name;
  const selectedTier = tiers.find((t) => t.value === tier);
  const selectedFocus = focuses.find((f) => f.value === focus);
  const selectedMode = modes.find((m) => m.value === mode);

  const summary = [
    selectedSkillName,
    selectedTier?.meta,
    selectedFocus?.title,
    selectedMode?.title,
  ].filter(Boolean) as string[];

  // Submit → call Server Action (redirect is handled inside the action)
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSkillId || isPending) return;

    startTransition(async () => {
      await startInterviewSession({
        skillId: selectedSkillId,
        tier,
        type: focus,
        mode,
      });
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {/* ------------------------------------------------------------------ */}
      {/* Step 01 — Target Skill                                              */}
      {/* ------------------------------------------------------------------ */}
      <SetupSection
        step="01"
        title="Target Skill"
        description="Choose the domain you want to be evaluated on."
      >
        <div className="flex flex-col gap-4">
          {/* Search box */}
          <label className="relative block">
            <span className="sr-only">Search skills</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={skillQuery}
              onChange={(e) => handleSkillQueryChange(e.target.value)}
              placeholder="Search skills..."
              className="h-11 w-full rounded-xl border border-border bg-background pr-4 pl-10 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-3 focus:ring-ring/20"
            />
          </label>

          {/* Skill cards */}
          {visibleSkills.length > 0 ? (
            <div
              role="radiogroup"
              aria-labelledby="section-01"
              className="grid gap-3 sm:grid-cols-2"
            >
              {visibleSkills.map((skill) => (
                <OptionCard
                  key={skill.id}
                  name="skill"
                  value={String(skill.id)}
                  title={skill.name}
                  description={skill.level ?? undefined}
                  checked={selectedSkillId === skill.id}
                  onSelect={() => setSelectedSkillId(skill.id)}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              No skills match your search.
            </p>
          )}

          {/* Pagination */}
          {pageCount > 1 && (
            <div className="flex items-center justify-between gap-3" aria-label="Skill pagination">
              <p className="text-xs text-muted-foreground">
                Showing {(skillPage - 1) * SKILLS_PER_PAGE + 1}–
                {Math.min(skillPage * SKILLS_PER_PAGE, filteredSkills.length)} of{' '}
                {filteredSkills.length} skills
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Previous skills"
                  disabled={skillPage === 1}
                  onClick={() => setSkillPage((p) => p - 1)}
                >
                  <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground" aria-live="polite">
                  Page {skillPage} of {pageCount}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Next skills"
                  disabled={skillPage === pageCount}
                  onClick={() => setSkillPage((p) => p + 1)}
                >
                  Next
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </SetupSection>

      {/* ------------------------------------------------------------------ */}
      {/* Step 02 — Difficulty Tier                                           */}
      {/* ------------------------------------------------------------------ */}
      <SetupSection
        step="02"
        title="Difficulty Tier"
        description="Questions and follow-ups scale with the tier you select."
      >
        <div role="radiogroup" aria-labelledby="section-02" className="grid gap-3 sm:grid-cols-3">
          {tiers.map((option) => (
            <OptionCard
              key={option.value}
              name="tier"
              value={option.value}
              title={option.title}
              description={option.description}
              meta={option.meta}
              checked={tier === option.value}
              onSelect={setTier}
            />
          ))}
        </div>
      </SetupSection>

      {/* ------------------------------------------------------------------ */}
      {/* Step 03 — Question Focus                                            */}
      {/* ------------------------------------------------------------------ */}
      <SetupSection
        step="03"
        title="Question Focus"
        description="Decide whether to lean on theory or hands-on execution."
      >
        <div role="radiogroup" aria-labelledby="section-03" className="grid gap-3 sm:grid-cols-2">
          {focuses.map((option) => (
            <OptionCard
              key={option.value}
              name="focus"
              value={option.value}
              title={option.title}
              description={option.description}
              icon={option.icon}
              checked={focus === option.value}
              onSelect={(v) => setFocus(v as 'conceptual' | 'practical')}
            />
          ))}
        </div>
      </SetupSection>

      {/* ------------------------------------------------------------------ */}
      {/* Step 04 — Interview Mode                                            */}
      {/* ------------------------------------------------------------------ */}
      <SetupSection
        step="04"
        title="Interview Mode"
        description="Pick how you want to experience the session."
      >
        <div role="radiogroup" aria-labelledby="section-04" className="grid gap-4 md:grid-cols-2">
          {modes.map((option) => (
            <OptionCard
              key={option.value}
              name="mode"
              size="large"
              value={option.value}
              title={option.title}
              description={option.description}
              meta={option.meta}
              icon={option.icon}
              checked={mode === option.value}
              onSelect={(v) => setMode(v as 'voice' | 'text')}
              className="min-h-56"
            />
          ))}
        </div>
      </SetupSection>

      {/* ------------------------------------------------------------------ */}
      {/* Sticky launch bar                                                   */}
      {/* ------------------------------------------------------------------ */}
      <div className="sticky bottom-0 z-10 -mx-4 border-t border-border bg-background/85 px-4 pt-5 pb-6 backdrop-blur-md md:bottom-4 md:mx-0 md:mb-8 md:rounded-2xl md:border md:px-6 md:shadow-lg">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {/* Summary chips */}
          <dl className="flex flex-wrap items-center gap-2 text-xs" aria-label="Session summary">
            {summary.map((item) => (
              <div
                key={item}
                className="rounded-md border border-border bg-muted px-2 py-1 text-muted-foreground"
              >
                <dt className="sr-only">Selection</dt>
                <dd>{item}</dd>
              </div>
            ))}
          </dl>

          {/* Launch button — disabled while server action is in flight */}
          <Button
            type="submit"
            disabled={isPending || !selectedSkillId}
            className="h-12 w-full gap-2 rounded-xl px-8 text-base md:w-auto"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Launching…
              </>
            ) : (
              <>
                Launch Interview
                <ArrowRight className="size-4" aria-hidden="true" />
              </>
            )}
          </Button>
        </div>

        {mode === 'voice' && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground md:justify-end">
            <Info className="size-3.5" aria-hidden="true" />
            Requires microphone access for the AI Simulator.
          </p>
        )}
      </div>
    </form>
  );
}
