import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { InterviewsService } from './interviews.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('InterviewsService', () => {
  let service: InterviewsService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const mockPrismaService = {
      interviewSession: {
        create: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      interviewQuestion: {
        findMany: vi.fn(),
      },
      interviewResponse: {
        create: vi.fn(),
        findMany: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [InterviewsService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<InterviewsService>(InterviewsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('startSession', () => {
    it('should create an IN_PROGRESS session and return 3 random questions', async () => {
      const mockQuestions = [
        { id: 1, skillId: 10, promptText: 'Q1' },
        { id: 2, skillId: 10, promptText: 'Q2' },
        { id: 3, skillId: 10, promptText: 'Q3' },
        { id: 4, skillId: 10, promptText: 'Q4' },
      ];

      vi.mocked(prisma.interviewQuestion.findMany).mockResolvedValue(mockQuestions as any);
      vi.mocked(prisma.interviewSession.create).mockResolvedValue({
        id: 99,
        userId: 1,
        skillId: 10,
        status: 'IN_PROGRESS',
      } as any);

      const result = await service.startSession(1, [10]);

      expect(prisma.interviewSession.create).toHaveBeenCalledWith({
        data: {
          userId: 1,
          skillId: 10,
          status: 'IN_PROGRESS',
        },
      });

      expect(prisma.interviewQuestion.findMany).toHaveBeenCalledWith({
        where: { skillId: { in: [10] } },
      });

      expect(result.sessionId).toBe(99);
      expect(result.questions).toHaveLength(3);
    });

    it('should throw BadRequestException if skillIds is empty', async () => {
      await expect(service.startSession(1, [])).rejects.toThrow(BadRequestException);
    });
  });

  describe('submitResponse', () => {
    it('should create a response if session is active', async () => {
      vi.mocked(prisma.interviewSession.findUnique).mockResolvedValue({
        id: 99,
        userId: 1,
        status: 'IN_PROGRESS',
      } as any);
      vi.mocked(prisma.interviewResponse.create).mockResolvedValue({ id: 100 } as any);

      const result = await service.submitResponse(1, 99, {
        interviewQuestionId: 1,
        transcript: 'my answer',
        score: 4,
        feedbackNotes: 'good',
      });

      expect(prisma.interviewResponse.create).toHaveBeenCalledWith({
        data: {
          sessionId: 99,
          interviewQuestionId: 1,
          transcript: 'my answer',
          score: 4,
          feedbackNotes: 'good',
        },
      });
      expect(result.id).toBe(100);
    });

    it('should throw NotFoundException if session does not exist or does not belong to user', async () => {
      vi.mocked(prisma.interviewSession.findUnique).mockResolvedValue(null);
      await expect(
        service.submitResponse(1, 99, { interviewQuestionId: 1, transcript: '', score: 0 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if session is not IN_PROGRESS', async () => {
      vi.mocked(prisma.interviewSession.findUnique).mockResolvedValue({
        id: 99,
        userId: 1,
        status: 'COMPLETED',
      } as any);
      await expect(
        service.submitResponse(1, 99, { interviewQuestionId: 1, transcript: '', score: 0 }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('completeSession', () => {
    it('should average scores and mark as COMPLETED', async () => {
      vi.mocked(prisma.interviewSession.findUnique).mockResolvedValue({
        id: 99,
        userId: 1,
        status: 'IN_PROGRESS',
      } as any);

      const mockResponses = [{ score: 3 }, { score: 5 }, { score: 4 }];
      vi.mocked(prisma.interviewResponse.findMany).mockResolvedValue(mockResponses as any);

      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-09-20T12:00:00Z'));

      await service.completeSession(1, 99);

      expect(prisma.interviewSession.update).toHaveBeenCalledWith({
        where: { id: 99 },
        data: {
          status: 'COMPLETED',
          completedAt: new Date('2026-09-20T12:00:00Z'),
          overallScore: 4, // (3 + 5 + 4) / 3
        },
      });

      vi.useRealTimers();
    });

    it('should handle sessions with no scores gracefully', async () => {
      vi.mocked(prisma.interviewSession.findUnique).mockResolvedValue({
        id: 99,
        userId: 1,
        status: 'IN_PROGRESS',
      } as any);

      const mockResponses = [{ score: null }, { score: undefined }] as any;
      vi.mocked(prisma.interviewResponse.findMany).mockResolvedValue(mockResponses as any);

      await service.completeSession(1, 99);

      expect(prisma.interviewSession.update).toHaveBeenCalledWith({
        where: { id: 99 },
        data: expect.objectContaining({
          overallScore: 0, // Fallback if no valid scores exist
        }),
      });
    });
  });
});
