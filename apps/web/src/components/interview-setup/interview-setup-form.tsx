'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, Info, Loader2, Search } from 'lucide-react';
import { Button } from '@web/components/ui/button';
import { useAuthStore } from '@web/store/auth-store';
import { useStartInterview } from '@web/hooks/use-interviews';
import { useSkills } from '@web/hooks/use-study';
import { OptionCard } from './option-card';
import { SetupSection } from './setup-section';
import { findOption, focuses, modes, skills as staticSkills, tiers } from './setup-options';

// Map skill value from setup-options to API skill data by slug/name match
function resolveSkillId(
  apiSkills: Array<{ id: number; name: string; slug?: string }> | undefined,
  value: string,
): number | null {
  if (!apiSkills) return null;
  // Try slug match first, then name match
  const match =
    apiSkills.find((s) => s.slug === value) ||
    apiSkills.find((s) => s.name.toLowerCase().replace(/\s+/g, '-') === value) ||
    apiSkills.find((s) => s.name.toLowerCase().includes(value.toLowerCase().split('-')[0]));
  return match?.id ?? null;
}

export function InterviewSetupForm() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [skill, setSkill] = useState('frontend');
  const [tier, setTier] = useState('medium');
  const [focus, setFocus] = useState('conceptual');
  const [mode, setMode] = useState('voice');
  const [skillQuery, setSkillQuery] = useState('');
  const [skillPage, setSkillPage] = useState(1);
  const [isLaunching, setIsLaunching] = useState(false);
  const skillsPerPage = 6;

  const { data: apiSkills } = useSkills();
  const startMutation = useStartInterview();

  const filteredSkills = useMemo(() => {
    const query = skillQuery.trim().toLowerCase();
    return staticSkills.filter(
      (option) =>
        !query ||
        option.title.toLowerCase().includes(query) ||
        option.description.toLowerCase().includes(query),
    );
  }, [skillQuery]);

  const skillPageCount = Math.ceil(filteredSkills.length / skillsPerPage);
  const visibleSkills = filteredSkills.slice(
    (skillPage - 1) * skillsPerPage,
    skillPage * skillsPerPage,
  );

  function handleSkillQueryChange(value: string) {
    setSkillQuery(value);
    setSkillPage(1);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Validate auth
    if (!isAuthenticated) {
      toast.error('Please log in to start an interview session.');
      router.push('/login');
      return;
    }

    setIsLaunching(true);

    // Attempt to resolve real skill ID from the API, fallback to first available
    const resolvedSkillId = resolveSkillId(apiSkills, skill) ?? apiSkills?.[0]?.id;

    if (resolvedSkillId) {
      startMutation.mutate([resolvedSkillId], {
        onSuccess: (data) => {
          const sessionId = data.sessionId;
          if (mode === 'voice') {
            router.push(`/simulator/${sessionId}`);
          } else {
            router.push(`/interviews/${sessionId}`);
          }
        },
        onError: () => {
          toast.error('Failed to start interview session. Please try again.');
          setIsLaunching(false);
        },
      });
    } else {
      // Fallback: navigate with query params so /simulator or /interviews page can handle setup
      if (mode === 'voice') {
        router.push(`/simulator/new?skill=${skill}&tier=${tier}&focus=${focus}`);
      } else {
        router.push(`/interviews/new?skill=${skill}&tier=${tier}&focus=${focus}`);
      }
    }
  }

  const summary = [
    findOption(staticSkills, skill)?.title,
    findOption(tiers, tier)?.meta,
    findOption(focuses, focus)?.title,
    findOption(modes, mode)?.title,
  ].filter(Boolean) as string[];

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <SetupSection
        step="01"
        title="Target Skill"
        description="Choose the domain you want to be evaluated on."
      >
        <div className="flex flex-col gap-4">
          <label className="relative block">
            <span className="sr-only">Search skills</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={skillQuery}
              onChange={(event) => handleSkillQueryChange(event.target.value)}
              placeholder="Search skills..."
              className="h-11 w-full rounded-xl border border-border bg-background pr-4 pl-10 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-3 focus:ring-ring/20"
            />
          </label>

          {visibleSkills.length > 0 ? (
            <div
              role="radiogroup"
              aria-labelledby="section-01"
              className="grid gap-3 sm:grid-cols-2"
            >
              {visibleSkills.map((option) => (
                <OptionCard
                  key={option.value}
                  name="skill"
                  {...option}
                  checked={skill === option.value}
                  onSelect={setSkill}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              No skills match your search.
            </p>
          )}

          {skillPageCount > 1 && (
            <div className="flex items-center justify-between gap-3" aria-label="Skill pagination">
              <p className="text-xs text-muted-foreground">
                Showing {(skillPage - 1) * skillsPerPage + 1}–
                {Math.min(skillPage * skillsPerPage, filteredSkills.length)} of{' '}
                {filteredSkills.length} skills
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Previous skills"
                  disabled={skillPage === 1}
                  onClick={() => setSkillPage((page) => page - 1)}
                >
                  <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground" aria-live="polite">
                  Page {skillPage} of {skillPageCount}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Next skills"
                  disabled={skillPage === skillPageCount}
                  onClick={() => setSkillPage((page) => page + 1)}
                >
                  Next
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </SetupSection>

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
              {...option}
              checked={tier === option.value}
              onSelect={setTier}
            />
          ))}
        </div>
      </SetupSection>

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
              {...option}
              checked={focus === option.value}
              onSelect={setFocus}
            />
          ))}
        </div>
      </SetupSection>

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
              {...option}
              checked={mode === option.value}
              onSelect={setMode}
              className="min-h-56"
            />
          ))}
        </div>
      </SetupSection>

      {/* Sticky Launch Bar */}
      <div className="sticky bottom-0 z-10 -mx-4 border-t border-border bg-background/85 px-4 pt-5 pb-6 backdrop-blur-md md:bottom-4 md:mx-0 md:mb-8 md:rounded-2xl md:border md:px-6 md:shadow-lg">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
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
          <Button
            type="submit"
            disabled={isLaunching || startMutation.isPending}
            className="h-12 w-full gap-2 rounded-xl px-8 text-base md:w-auto"
          >
            {isLaunching || startMutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Launching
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
