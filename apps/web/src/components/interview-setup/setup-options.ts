import {
  BookOpen,
  Bot,
  ClipboardCheck,
  Code2,
  LayoutTemplate,
  Network,
  ShieldCheck,
  Database,
  type LucideIcon,
} from 'lucide-react';

type Option = {
  value: string;
  title: string;
  description: string;
  icon?: LucideIcon;
  meta?: string;
};

export const skills: Option[] = [
  {
    value: 'frontend',
    title: 'Frontend Architecture',
    description: 'Rendering, state, performance, and component design.',
    icon: LayoutTemplate,
  },
  {
    value: 'system-design',
    title: 'System Design',
    description: 'Scalability, distributed systems, and trade-offs.',
    icon: Network,
  },
  {
    value: 'security',
    title: 'Application Security',
    description: 'Threat modeling, auth, and common vulnerabilities.',
    icon: ShieldCheck,
  },
  {
    value: 'data',
    title: 'Data Engineering',
    description: 'Modeling, pipelines, indexing, and query tuning.',
    icon: Database,
  },
];

export const tiers: Option[] = [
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

export const focuses: Option[] = [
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

export const modes: Option[] = [
  {
    value: 'voice',
    meta: 'Recommended',
    title: 'AI Voice Simulator',
    description:
      'Real-time voice conversation with the AI Orb. Adaptive follow-ups based on your answers.',
    icon: Bot,
  },
  {
    value: 'self',
    meta: 'Text-based',
    title: 'Self-Assessment',
    description:
      'Manual pacing with standardized grading rubrics. Review and score at your own speed.',
    icon: ClipboardCheck,
  },
];

export function findOption(options: Option[], value: string) {
  return options.find((option) => option.value === value);
}
