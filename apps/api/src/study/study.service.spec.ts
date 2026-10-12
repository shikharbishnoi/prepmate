import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StudyService } from './study.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ConflictException, NotFoundException } from '@nestjs/common';
import * as core from '@prepmate/core';

describe('StudyService', () => {
  let service: StudyService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const mockPrismaService = {
      topicSelection: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
      reviewState: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      $transaction: vi.fn((callback) => callback(mockPrismaService)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [StudyService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<StudyService>(StudyService);
    prisma = module.get<PrismaService>(PrismaService);

    // Mock the date so we can predictably test nextDueAt
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-20T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('enroll', () => {
    it('should create a topic selection and default review state if not enrolled', async () => {
      vi.mocked(prisma.topicSelection.findUnique).mockResolvedValue(null);

      const mockState = {
        intervalDays: 0,
        easeFactor: 2.5,
        successfulRecalls: 0,
        inRetryLoop: false,
      };

      vi.spyOn(core, 'createDefaultState').mockReturnValue(mockState);

      vi.mocked(prisma.topicSelection.create).mockResolvedValue({
        id: 1,
        userId: 1,
        topicId: 10,
        createdAt: new Date(),
      });
      vi.mocked(prisma.reviewState.create).mockResolvedValue({
        id: 1,
        userId: 1,
        topicId: 10,
        ...mockState,
        nextDueAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.enroll(1, 10);

      expect(prisma.topicSelection.findUnique).toHaveBeenCalledWith({
        where: { userId_topicId: { userId: 1, topicId: 10 } },
      });
      expect(prisma.topicSelection.create).toHaveBeenCalled();
      expect(prisma.reviewState.create).toHaveBeenCalledWith({
        data: {
          userId: 1,
          topicId: 10,
          intervalDays: 0,
          easeFactor: 2.5,
          successfulRecalls: 0,
          inRetryLoop: false,
          nextDueAt: new Date('2026-09-20T12:00:00Z'),
        },
      });
      expect(result).toHaveProperty('success', true);
    });

    it('should throw ConflictException if already enrolled', async () => {
      vi.mocked(prisma.topicSelection.findUnique).mockResolvedValue({
        id: 1,
        userId: 1,
        topicId: 10,
        createdAt: new Date(),
      });
      await expect(service.enroll(1, 10)).rejects.toThrow(ConflictException);
    });
  });

  describe('getDueTopics', () => {
    it('should fetch review states where nextDueAt is in the past or now', async () => {
      const mockStates = [{ topicId: 10, nextDueAt: new Date('2026-09-19T12:00:00Z') }];
      vi.mocked(prisma.reviewState.findMany).mockResolvedValue(mockStates as any);

      const result = await service.getDueTopics(1);

      expect(prisma.reviewState.findMany).toHaveBeenCalledWith({
        where: {
          userId: 1,
          nextDueAt: {
            lte: new Date('2026-09-20T12:00:00Z'),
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
      expect(result).toEqual(mockStates);
    });
  });

  describe('submitReview', () => {
    it('should fetch current state, calculate next, and update db', async () => {
      const currentState = {
        userId: 1,
        topicId: 10,
        intervalDays: 0,
        easeFactor: 2.5,
        successfulRecalls: 0,
        inRetryLoop: false,
        nextDueAt: new Date(),
      };

      const nextState = {
        intervalDays: 1,
        easeFactor: 2.6,
        successfulRecalls: 1,
        inRetryLoop: false,
      };

      vi.mocked(prisma.reviewState.findUnique).mockResolvedValue(currentState as any);
      vi.spyOn(core, 'calculateNextReview').mockReturnValue(nextState);

      await service.submitReview(1, 10, 4);

      expect(core.calculateNextReview).toHaveBeenCalledWith(
        {
          intervalDays: 0,
          easeFactor: 2.5,
          successfulRecalls: 0,
          inRetryLoop: false,
        },
        4,
      );

      // nextDueAt should be now + 1 day = 2026-09-21T12:00:00Z
      expect(prisma.reviewState.update).toHaveBeenCalledWith({
        where: { userId_topicId: { userId: 1, topicId: 10 } },
        data: {
          ...nextState,
          nextDueAt: new Date('2026-09-21T12:00:00Z'),
        },
      });
    });

    it('should throw NotFoundException if topic not enrolled', async () => {
      vi.mocked(prisma.reviewState.findUnique).mockResolvedValue(null);
      await expect(service.submitReview(1, 10, 4)).rejects.toThrow(NotFoundException);
    });
  });
});
