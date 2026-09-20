import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TopicsService } from './topics.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException } from '@nestjs/common';

describe('TopicsService', () => {
  let service: TopicsService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const mockPrismaService = {
      topic: {
        findMany: vi.fn().mockResolvedValue([
          { id: 1, title: 'Basics' },
          { id: 2, title: 'Advanced' },
        ]),
        findUnique: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [TopicsService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<TopicsService>(TopicsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should find topics by skillId, ordered by difficulty and index', async () => {
    const result = await service.findBySkillId(42);
    expect(prisma.topic.findMany).toHaveBeenCalledWith({
      where: { skillId: 42 },
      orderBy: [{ difficultyTier: 'asc' }, { orderIndex: 'asc' }],
    });
    expect(result).toHaveLength(2);
  });

  it('should find a single topic with its items', async () => {
    const mockTopic = { id: 1, title: 'Basics', items: [] };
    vi.mocked(prisma.topic.findUnique).mockResolvedValue(mockTopic as any);

    const result = await service.findOneWithItems(1);
    expect(prisma.topic.findUnique).toHaveBeenCalledWith({
      where: { id: 1 },
      include: {
        items: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });
    expect(result).toEqual(mockTopic);
  });

  it('should throw NotFoundException if topic not found', async () => {
    vi.mocked(prisma.topic.findUnique).mockResolvedValue(null);

    await expect(service.findOneWithItems(999)).rejects.toThrow(NotFoundException);
  });
});
