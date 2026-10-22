'use server';

import { prisma } from '@web/lib/prisma';

export type StudyTopic = {
  id: string;
  name: string;
  skill: string;
  tier: 1 | 2 | 3;
  interval: string;
  status: 'due' | 'retry' | 'overdue';
  easeFactor: number;
};

export type InterviewSessionItem = {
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
  icon: 'code' | 'network' | 'database' | 'braces' | 'cpu' | 'layout' | 'server' | 'shield';
  level: string;
  acquired: number;
  total: number;
};

export type NextLesson = {
  topicId: string;
  track: string;
  module: string;
  title: string;
  summary: string;
  readMinutes: number;
  progress: number;
};

export type DashboardMetrics = {
  user: {
    name: string;
    firstName: string;
    streakDays: number;
  };
  metrics: {
    dueToday: number;
    inRetryLoop: number;
    mastered: number;
    masteredDelta: number;
    avgScore: number;
    sessions: number;
    coverage: number;
    activeTracks: number;
    recentScores: number[];
  };
  dueReviewCount: number;
  studyQueue: StudyTopic[];
  interviewSessions: InterviewSessionItem[];
  skillTracks: SkillTrack[];
  nextLesson: NextLesson | null;
};

export async function getDashboardMetrics(userId: number): Promise<DashboardMetrics> {
  const now = new Date();
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // 1. User details & last accessed topic
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      lastAccessedTopic: {
        include: {
          skill: true,
        },
      },
    },
  });

  const userName = user?.name || 'Engineer';
  const firstName = userName.split(' ')[0] || 'Engineer';
  const currentStreak = user?.currentStreak ?? 0;

  // 2. ReviewState counts (due today, retry loop, mastered, recent delta)
  const [dueTodayCount, inRetryLoopCount, masteredCount, masteredDelta] = await Promise.all([
    prisma.reviewState.count({
      where: {
        userId,
        nextDueAt: { lte: now },
      },
    }),
    prisma.reviewState.count({
      where: {
        userId,
        inRetryLoop: true,
      },
    }),
    prisma.reviewState.count({
      where: {
        userId,
        successfulRecalls: { gte: 5 },
      },
    }),
    prisma.reviewState.count({
      where: {
        userId,
        successfulRecalls: { gte: 5 },
        updatedAt: { gte: oneWeekAgo },
      },
    }),
  ]);

  // 3. Interview Stats (count, avg score, recent score history)
  const [interviewCount, interviewAvgAggregate, completedSessionsForScores] = await Promise.all([
    prisma.interviewSession.count({
      where: {
        userId,
        status: 'COMPLETED',
      },
    }),
    prisma.interviewSession.aggregate({
      where: {
        userId,
        status: 'COMPLETED',
        overallScore: { not: null },
      },
      _avg: {
        overallScore: true,
      },
    }),
    prisma.interviewSession.findMany({
      where: {
        userId,
        status: 'COMPLETED',
        overallScore: { not: null },
      },
      orderBy: { completedAt: 'asc' },
      select: { overallScore: true },
      take: 12,
    }),
  ]);

  const avgScore = Number((interviewAvgAggregate._avg.overallScore ?? 0).toFixed(1));
  const recentScores = completedSessionsForScores
    .map((s) => s.overallScore)
    .filter((score): score is number => score !== null);

  // 4. Recent completed sessions with feedback notes and skill
  const recentSessionsRaw = await prisma.interviewSession.findMany({
    where: {
      userId,
      status: 'COMPLETED',
    },
    orderBy: {
      completedAt: 'desc',
    },
    take: 5,
    include: {
      skill: true,
      interviewResponses: {
        where: {
          feedbackNotes: { not: null },
        },
        take: 1,
        select: {
          feedbackNotes: true,
          question: {
            select: {
              promptText: true,
            },
          },
        },
      },
    },
  });

  const recentSessions: InterviewSessionItem[] = recentSessionsRaw.map((s) => {
    const dateStr = s.completedAt
      ? s.completedAt.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : 'Recent';
    const duration =
      s.completedAt && s.startedAt
        ? Math.max(1, Math.round((s.completedAt.getTime() - s.startedAt.getTime()) / 60000))
        : 30;
    const prompt = s.interviewResponses[0]?.question?.promptText;
    const sessionType = prompt
      ? prompt.length > 35
        ? `${prompt.slice(0, 35)}...`
        : prompt
      : 'Technical Session';

    return {
      id: `s-${s.id}`,
      date: dateStr,
      skill: s.skill?.name || 'General',
      type: sessionType,
      score: Number((s.overallScore ?? 0).toFixed(1)),
      durationMin: duration,
      feedback: s.interviewResponses[0]?.feedbackNotes || 'Completed interview session.',
    };
  });

  // 5. Active Study Queue
  const studyQueueRaw = await prisma.reviewState.findMany({
    where: {
      userId,
      OR: [{ nextDueAt: { lte: now } }, { inRetryLoop: true }],
    },
    orderBy: [{ inRetryLoop: 'desc' }, { nextDueAt: 'asc' }],
    take: 10,
    include: {
      topic: {
        include: {
          skill: true,
        },
      },
    },
  });

  const studyQueue: StudyTopic[] = studyQueueRaw.map((r) => {
    let status: 'due' | 'retry' | 'overdue' = 'due';
    let interval = 'Due today';

    if (r.inRetryLoop) {
      status = 'retry';
      interval = 'Retry · 10m';
    } else if (r.nextDueAt.getTime() < now.getTime() - 24 * 60 * 60 * 1000) {
      status = 'overdue';
      const daysOverdue = Math.max(
        1,
        Math.floor((now.getTime() - r.nextDueAt.getTime()) / (24 * 60 * 60 * 1000)),
      );
      interval = `Overdue ${daysOverdue}d`;
    } else if (r.intervalDays > 1) {
      interval = `${r.intervalDays}d interval`;
    }

    const rawTier = r.topic.difficultyTier || 1;
    const tier: 1 | 2 | 3 = rawTier <= 1 ? 1 : rawTier >= 3 ? 3 : 2;

    return {
      id: `topic-${r.topic.id}`,
      name: r.topic.title,
      skill: r.topic.skill.name,
      tier,
      interval,
      status,
      easeFactor: Number(r.easeFactor.toFixed(2)),
    };
  });

  // 6. Enrolled Skills & Topics Progress
  const skillsWithTopics = await prisma.skill.findMany({
    include: {
      topics: {
        select: {
          id: true,
          topicSelections: {
            where: { userId },
            select: { id: true },
          },
        },
      },
    },
    orderBy: { id: 'asc' },
  });

  const allowedIcons = [
    'code',
    'network',
    'database',
    'braces',
    'cpu',
    'layout',
    'server',
    'shield',
  ] as const;
  type IconType = (typeof allowedIcons)[number];

  const skillTracks: SkillTrack[] = skillsWithTopics.map((skill) => {
    const iconCandidate = skill.icon?.toLowerCase() as IconType | undefined;
    const icon: IconType =
      iconCandidate && allowedIcons.includes(iconCandidate) ? iconCandidate : 'code';
    const total = skill.topics.length;
    const acquired = skill.topics.filter((t) => t.topicSelections.length > 0).length;

    return {
      id: skill.slug || `skill-${skill.id}`,
      name: skill.name,
      icon,
      level: skill.level || 'Intermediate',
      acquired,
      total,
    };
  });

  const totalCurriculumTopics = skillsWithTopics.reduce((acc, s) => acc + s.topics.length, 0);
  const totalAcquiredTopics = skillsWithTopics.reduce(
    (acc, s) => acc + s.topics.filter((t) => t.topicSelections.length > 0).length,
    0,
  );
  const coverage =
    totalCurriculumTopics > 0 ? Math.round((totalAcquiredTopics / totalCurriculumTopics) * 100) : 0;

  // 7. Next Lesson (lastAccessedTopic or fallback)
  let nextLessonTopic = user?.lastAccessedTopic;

  if (!nextLessonTopic) {
    const firstSelection = await prisma.topicSelection.findFirst({
      where: { userId },
      include: {
        topic: {
          include: {
            skill: true,
          },
        },
      },
      orderBy: { id: 'asc' },
    });

    if (firstSelection) {
      nextLessonTopic = firstSelection.topic;
    } else {
      nextLessonTopic = await prisma.topic.findFirst({
        include: {
          skill: true,
        },
        orderBy: { id: 'asc' },
      });
    }
  }

  const nextLesson: NextLesson | null = nextLessonTopic
    ? {
        topicId: String(nextLessonTopic.id),
        track: nextLessonTopic.skill.name,
        module: `Tier ${nextLessonTopic.difficultyTier} · Module ${nextLessonTopic.orderIndex || 1}`,
        title: nextLessonTopic.title,
        summary: nextLessonTopic.lessonText
          ? nextLessonTopic.lessonText
              .slice(0, 160)
              .replace(/[#*`\n]/g, ' ')
              .trim() + '...'
          : 'Deepen your technical understanding and review key implementation details.',
        readMinutes: Math.max(3, Math.ceil((nextLessonTopic.lessonText?.length || 400) / 400)),
        progress: 0,
      }
    : null;

  return {
    user: {
      name: userName,
      firstName,
      streakDays: currentStreak,
    },
    metrics: {
      dueToday: dueTodayCount,
      inRetryLoop: inRetryLoopCount,
      mastered: masteredCount,
      masteredDelta,
      avgScore,
      sessions: interviewCount,
      coverage,
      activeTracks: skillTracks.length,
      recentScores,
    },
    dueReviewCount: dueTodayCount,
    studyQueue,
    interviewSessions: recentSessions,
    skillTracks,
    nextLesson,
  };
}
