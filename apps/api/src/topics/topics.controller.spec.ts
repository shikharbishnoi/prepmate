import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TopicsController } from './topics.controller.js';
import { TopicsService } from './topics.service.js';
import { JwtService } from '@nestjs/jwt';

describe('TopicsController', () => {
  let controller: TopicsController;
  let service: TopicsService;

  beforeEach(async () => {
    const mockTopicsService = {
      findBySkillId: vi.fn().mockResolvedValue([{ id: 1, title: 'Topic 1' }]),
      findOneWithItems: vi.fn().mockResolvedValue({ id: 1, items: [] }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TopicsController],
      providers: [
        { provide: TopicsService, useValue: mockTopicsService },
        { provide: JwtService, useValue: {} },
      ],
    }).compile();

    controller = module.get<TopicsController>(TopicsController);
    service = module.get<TopicsService>(TopicsService);
  });

  it('should map GET /skills/:skillId/topics', async () => {
    const result = await controller.findBySkillId(42);
    expect(service.findBySkillId).toHaveBeenCalledWith(42);
    expect(result).toHaveLength(1);
  });

  it('should map GET /topics/:id', async () => {
    const result = await controller.findOne(1);
    expect(service.findOneWithItems).toHaveBeenCalledWith(1);
    expect(result.id).toBe(1);
  });
});
