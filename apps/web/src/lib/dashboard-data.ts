export type StudyTopic = {
  id: string;
  name: string;
  skill: string;
  tier: 1 | 2 | 3;
  interval: string;
  status: 'due' | 'retry' | 'overdue';
  easeFactor: number;
};

export type InterviewSession = {
  id: string;
  date: string;
  skill: string;
  type: string;
  score: number;
  durationMin: number;
  feedback: string;
};

export type SkillTrack = {
  id: string;
  name: string;
  icon: 'code' | 'network' | 'database' | 'braces' | 'cpu';
  level: string;
  acquired: number;
  total: number;
};

export const user = {
  firstName: 'Shikhar',
  streakDays: 6,
};

export const dueReviewCount = 8;

export const metrics = {
  dueToday: 8,
  inRetryLoop: 2,
  mastered: 34,
  masteredDelta: 3,
  avgScore: 4.2,
  sessions: 12,
  coverage: 68,
  activeTracks: 5,
};

export const studyQueue: StudyTopic[] = [
  {
    id: 'react-fiber',
    name: 'React Fiber Architecture',
    skill: 'React',
    tier: 2,
    interval: 'Due today',
    status: 'due',
    easeFactor: 2.36,
  },
  {
    id: 'sql-indexing',
    name: 'SQL Indexing & B-Trees',
    skill: 'Database',
    tier: 2,
    interval: 'Due today',
    status: 'due',
    easeFactor: 2.5,
  },
  {
    id: 'event-loop',
    name: 'JavaScript Event Loop',
    skill: 'JavaScript',
    tier: 1,
    interval: 'Retry · 10m',
    status: 'retry',
    easeFactor: 1.96,
  },
  {
    id: 'consistent-hashing',
    name: 'Consistent Hashing',
    skill: 'System Design',
    tier: 3,
    interval: 'Overdue 1d',
    status: 'overdue',
    easeFactor: 2.18,
  },
  {
    id: 'ts-generics',
    name: 'Conditional & Mapped Types',
    skill: 'TypeScript',
    tier: 2,
    interval: 'Due today',
    status: 'due',
    easeFactor: 2.6,
  },
  {
    id: 'mvcc',
    name: 'MVCC & Isolation Levels',
    skill: 'Database',
    tier: 3,
    interval: 'Retry · 1h',
    status: 'retry',
    easeFactor: 1.82,
  },
  {
    id: 'rsc',
    name: 'React Server Components',
    skill: 'Next.js',
    tier: 2,
    interval: 'Due today',
    status: 'due',
    easeFactor: 2.42,
  },
  {
    id: 'rate-limiting',
    name: 'Rate Limiter Design',
    skill: 'System Design',
    tier: 2,
    interval: 'Due today',
    status: 'due',
    easeFactor: 2.3,
  },
];

export const interviewSessions: InterviewSession[] = [
  {
    id: 's12',
    date: 'Oct 11, 2026',
    skill: 'JavaScript',
    type: 'Technical deep-dive',
    score: 4.5,
    durationMin: 32,
    feedback: 'Strong depth on closures, improve verbal pacing.',
  },
  {
    id: 's11',
    date: 'Oct 9, 2026',
    skill: 'System Design',
    type: 'Design a URL shortener',
    score: 3.8,
    durationMin: 45,
    feedback: 'Good capacity estimates; clarify trade-offs between SQL and KV earlier.',
  },
  {
    id: 's10',
    date: 'Oct 7, 2026',
    skill: 'PostgreSQL',
    type: 'Query optimization',
    score: 4.6,
    durationMin: 28,
    feedback: 'Excellent explanation of EXPLAIN plans and composite indexes.',
  },
  {
    id: 's9',
    date: 'Oct 4, 2026',
    skill: 'React',
    type: 'Behavioral + technical',
    score: 4.1,
    durationMin: 36,
    feedback: 'Clear STAR structure. Tighten the reconciliation explanation.',
  },
  {
    id: 's8',
    date: 'Oct 2, 2026',
    skill: 'TypeScript',
    type: 'Live coding',
    score: 3.6,
    durationMin: 40,
    feedback: 'Solved the problem; narrate type narrowing decisions out loud.',
  },
];

export const skillTracks: SkillTrack[] = [
  {
    id: 'ts-next',
    name: 'TypeScript & Next.js',
    icon: 'code',
    level: 'Advanced',
    acquired: 42,
    total: 52,
  },
  {
    id: 'system-design',
    name: 'System Design',
    icon: 'network',
    level: 'Intermediate',
    acquired: 18,
    total: 36,
  },
  {
    id: 'postgres',
    name: 'PostgreSQL',
    icon: 'database',
    level: 'Intermediate',
    acquired: 21,
    total: 30,
  },
  {
    id: 'js-core',
    name: 'JavaScript Internals',
    icon: 'braces',
    level: 'Advanced',
    acquired: 27,
    total: 32,
  },
  { id: 'os', name: 'Operating Systems', icon: 'cpu', level: 'Beginner', acquired: 6, total: 28 },
];

export const nextLesson = {
  topicId: 'react-concurrent-rendering',
  track: 'TypeScript & Next.js',
  module: 'Module 6 · Rendering',
  title: 'Concurrent Rendering & Transitions',
  summary:
    'How React interrupts, prioritizes, and resumes work with lanes, useTransition, and Suspense boundaries.',
  readMinutes: 12,
  progress: 40,
};
