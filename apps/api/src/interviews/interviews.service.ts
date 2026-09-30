import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { InterviewStatus } from '@prisma/client';

export interface SubmitResponseParams {
  interviewQuestionId: number;
  transcript: string;
  score: number;
  feedbackNotes?: string;
}

@Injectable()
export class InterviewsService {
  constructor(private prisma: PrismaService) {}

  async getSession(userId: number, sessionId: number) {
    const session = await this.prisma.interviewSession.findUnique({
      where: { id: sessionId },
      include: {
        interviewResponses: {
          orderBy: { id: 'asc' },
          include: {
            question: true,
          },
        },
      },
    });

    if (!session || session.userId !== userId) {
      throw new NotFoundException('Interview session not found');
    }

    const answeredQuestionIds = session.interviewResponses.map((r) => r.interviewQuestionId);
    const answeredQuestions = session.interviewResponses.map((r) => r.question);

    // Fetch remaining random questions to fulfill a 3-question quota if needed
    const remainingNeeded = Math.max(0, 3 - answeredQuestionIds.length);
    let pendingQuestions: any[] = [];

    if (remainingNeeded > 0 && session.status === InterviewStatus.IN_PROGRESS) {
      const allMatching = await this.prisma.interviewQuestion.findMany({
        where: {
          skillId: session.skillId,
          id: { notIn: answeredQuestionIds },
        },
        orderBy: { id: 'asc' },
      });
      pendingQuestions = allMatching.slice(0, remainingNeeded);
    }

    const sessionQuestions = [...answeredQuestions, ...pendingQuestions];

    return {
      session,
      sessionQuestions,
    };
  }

  async startSession(userId: number, skillIds: number[]) {
    if (!skillIds || skillIds.length === 0) {
      throw new BadRequestException('At least one skillId is required to start a session');
    }

    const session = await this.prisma.interviewSession.create({
      data: {
        userId,
        skillId: skillIds[0],
        status: InterviewStatus.IN_PROGRESS,
      },
    });

    const allMatchingQuestions = await this.prisma.interviewQuestion.findMany({
      where: {
        skillId: { in: skillIds },
      },
    });

    // Shuffle and pick 3
    const shuffled = allMatchingQuestions.sort(() => 0.5 - Math.random());
    const selectedQuestions = shuffled.slice(0, 3);

    return {
      sessionId: session.id,
      questions: selectedQuestions,
    };
  }

  async submitResponse(userId: number, sessionId: number, params: SubmitResponseParams) {
    const session = await this.prisma.interviewSession.findUnique({
      where: { id: sessionId },
    });

    if (!session || session.userId !== userId) {
      throw new NotFoundException('Interview session not found');
    }

    if (session.status !== InterviewStatus.IN_PROGRESS) {
      throw new BadRequestException('Cannot submit responses to a completed session');
    }

    return this.prisma.interviewResponse.create({
      data: {
        sessionId,
        interviewQuestionId: params.interviewQuestionId,
        transcript: params.transcript,
        score: params.score,
        feedbackNotes: params.feedbackNotes,
      },
    });
  }

  async completeSession(userId: number, sessionId: number) {
    const session = await this.prisma.interviewSession.findUnique({
      where: { id: sessionId },
    });

    if (!session || session.userId !== userId) {
      throw new NotFoundException('Interview session not found');
    }

    if (session.status !== InterviewStatus.IN_PROGRESS) {
      throw new BadRequestException('Session is already completed');
    }

    const responses = await this.prisma.interviewResponse.findMany({
      where: { sessionId },
    });

    let overallScore = 0;
    const validScores = responses.filter((r) => r.score !== null && r.score !== undefined);

    if (validScores.length > 0) {
      const sum = validScores.reduce((acc, curr) => acc + (curr.score as number), 0);
      overallScore = sum / validScores.length;
    }

    return this.prisma.interviewSession.update({
      where: { id: sessionId },
      data: {
        status: InterviewStatus.COMPLETED,
        completedAt: new Date(),
        overallScore,
      },
    });
  }
}
