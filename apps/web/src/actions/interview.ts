'use server';

import { redirect } from 'next/navigation';
import { prisma } from '@web/lib/prisma';

// Temporarily hardcoded until session auth is fully wired
const ACTIVE_USER_ID = 1;

export type StartInterviewInput = {
  skillId: number;
  tier: string;
  type: 'conceptual' | 'practical';
  mode: 'voice' | 'text';
};

export async function startInterviewSession(data: StartInterviewInput): Promise<never> {
  const session = await prisma.interviewSession.create({
    data: {
      userId: ACTIVE_USER_ID,
      skillId: data.skillId,
      status: 'IN_PROGRESS',
    },
    select: { id: true },
  });

  if (data.mode === 'voice') {
    redirect(`/simulator/${session.id}`);
  } else {
    redirect(`/interviews/${session.id}`);
  }
}

export async function getInterviewSessionData(sessionId: number) {
  const session = await prisma.interviewSession.findUnique({
    where: { id: sessionId },
    include: {
      interviewResponses: {
        orderBy: { id: 'asc' },
        include: {
          question: true,
        },
      },
      skill: true,
    },
  });

  if (!session) {
    return null;
  }

  const answeredQuestionIds = session.interviewResponses.map((r) => r.interviewQuestionId);
  const answeredQuestions = session.interviewResponses.map((r) => r.question);

  const remainingNeeded = Math.max(0, 3 - answeredQuestionIds.length);
  let pendingQuestions: any[] = [];

  if (remainingNeeded > 0 && session.status === 'IN_PROGRESS') {
    let allMatching = await prisma.interviewQuestion.findMany({
      where: {
        skillId: session.skillId,
        id: { notIn: answeredQuestionIds },
      },
      orderBy: { id: 'asc' },
    });

    if (allMatching.length === 0) {
      allMatching = await prisma.interviewQuestion.findMany({
        where: {
          id: { notIn: answeredQuestionIds },
        },
        orderBy: { id: 'asc' },
        take: remainingNeeded,
      });
    }

    pendingQuestions = allMatching.slice(0, remainingNeeded);
  }

  const sessionQuestions = [...answeredQuestions, ...pendingQuestions];

  return {
    session,
    sessionQuestions,
  };
}

export async function submitInterviewResponseAction(params: {
  sessionId: number;
  interviewQuestionId: number;
  transcript: string;
  score?: number;
  feedbackNotes?: string;
}) {
  const session = await prisma.interviewSession.findUnique({
    where: { id: params.sessionId },
  });

  if (!session) {
    throw new Error('Interview session not found');
  }

  return prisma.interviewResponse.create({
    data: {
      sessionId: params.sessionId,
      interviewQuestionId: params.interviewQuestionId,
      transcript: params.transcript,
      score: params.score,
      feedbackNotes: params.feedbackNotes,
    },
  });
}

export async function completeInterviewSessionAction(sessionId: number) {
  const responses = await prisma.interviewResponse.findMany({
    where: { sessionId },
  });

  let overallScore = 0;
  const validScores = responses.filter((r) => r.score !== null && r.score !== undefined);

  if (validScores.length > 0) {
    const sum = validScores.reduce((acc, curr) => acc + (curr.score as number), 0);
    overallScore = sum / validScores.length;
  }

  return prisma.interviewSession.update({
    where: { id: sessionId },
    data: {
      status: 'COMPLETED',
      completedAt: new Date(),
      overallScore,
    },
  });
}
