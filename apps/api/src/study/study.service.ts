import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { createDefaultState, calculateNextReview } from '@prepmate/core';
import type { SM2GradeValue } from '@prepmate/core';

@Injectable()
export class StudyService {
  constructor(private prisma: PrismaService) {}

  async enroll(userId: number, topicId: number) {
    const existing = await this.prisma.topicSelection.findUnique({
      where: { userId_topicId: { userId, topicId } },
    });

    if (existing) {
      throw new ConflictException('User is already enrolled in this topic');
    }

    const defaultState = createDefaultState();

    await this.prisma.$transaction(async (tx) => {
      await tx.topicSelection.create({
        data: { userId, topicId },
      });

      await tx.reviewState.create({
        data: {
          userId,
          topicId,
          ...defaultState,
          nextDueAt: new Date(), // Due immediately
        },
      });
    });

    return { success: true, message: 'Enrolled successfully' };
  }

  async getDueTopics(userId: number) {
    return this.prisma.reviewState.findMany({
      where: {
        userId,
        nextDueAt: {
          lte: new Date(),
        },
      },
      include: {
        topic: {
          include: {
            items: true,
          },
        },
      },
    });
  }

  async submitReview(userId: number, topicId: number, grade: number) {
    const currentStateRecord = await this.prisma.reviewState.findUnique({
      where: { userId_topicId: { userId, topicId } },
    });

    if (!currentStateRecord) {
      throw new NotFoundException('Review state not found. Are you enrolled in this topic?');
    }

    const currentState = {
      intervalDays: currentStateRecord.intervalDays,
      easeFactor: currentStateRecord.easeFactor,
      successfulRecalls: currentStateRecord.successfulRecalls,
      inRetryLoop: currentStateRecord.inRetryLoop,
    };

    const nextState = calculateNextReview(currentState, grade as SM2GradeValue);

    // Calculate new due date
    const nextDueAt = new Date();
    nextDueAt.setDate(nextDueAt.getDate() + nextState.intervalDays);

    return this.prisma.reviewState.update({
      where: { userId_topicId: { userId, topicId } },
      data: {
        ...nextState,
        nextDueAt,
      },
    });
  }
}
