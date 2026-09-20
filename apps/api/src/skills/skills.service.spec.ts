import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SkillsService } from './skills.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('SkillsService', () => {
  let service: SkillsService;
  let prisma: PrismaService;

  beforeEach(async () => {
    // Mock the Prisma service
    const mockPrismaService = {
      skill: {
        findMany: vi.fn().mockResolvedValue([
          { id: 1, name: 'TypeScript', slug: 'typescript', createdAt: new Date() },
          { id: 2, name: 'React', slug: 'react', createdAt: new Date() },
        ]),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [SkillsService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<SkillsService>(SkillsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all skills sorted by name', async () => {
    const skills = await service.findAll();

    expect(prisma.skill.findMany).toHaveBeenCalledWith({
      orderBy: { name: 'asc' },
    });
    expect(skills).toHaveLength(2);
    expect(skills[0].name).toBe('TypeScript');
  });
});
