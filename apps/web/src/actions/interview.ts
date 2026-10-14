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
