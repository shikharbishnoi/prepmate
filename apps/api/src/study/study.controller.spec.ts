import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StudyController } from './study.controller.js';
import { StudyService } from './study.service.js';

import { JwtService } from '@nestjs/jwt';

describe('StudyController', () => {
  let controller: StudyController;
  let service: StudyService;

  beforeEach(async () => {
    const mockStudyService = {
      enroll: vi.fn(),
      getDueTopics: vi.fn(),
      submitReview: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [StudyController],
      providers: [
        { provide: StudyService, useValue: mockStudyService },
        { provide: JwtService, useValue: {} },
      ],
    }).compile();

    controller = module.get<StudyController>(StudyController);
    service = module.get<StudyService>(StudyService);
  });

  describe('enroll', () => {
    it('should extract userId from JWT and call service', async () => {
      vi.mocked(service.enroll).mockResolvedValue({
        success: true,
        message: 'Enrolled successfully',
      });

      const result = await controller.enroll({ sub: 1, email: 'test@example.com' }, 10);

      expect(service.enroll).toHaveBeenCalledWith(1, 10);
      expect(result).toEqual({ success: true, message: 'Enrolled successfully' });
    });
  });

  describe('getDueTopics', () => {
    it('should extract userId from JWT and call service', async () => {
      vi.mocked(service.getDueTopics).mockResolvedValue([] as any);

      const result = await controller.getDueTopics({ sub: 1, email: 'test@example.com' });

      expect(service.getDueTopics).toHaveBeenCalledWith(1);
      expect(result).toEqual([]);
    });
  });

  describe('submitReview', () => {
    it('should extract userId from JWT and pass grade to service', async () => {
      vi.mocked(service.submitReview).mockResolvedValue({} as any);

      await controller.submitReview(
        { sub: 1, email: 'test@example.com' },
        { topicId: 10, grade: 4 },
      );

      expect(service.submitReview).toHaveBeenCalledWith(1, 10, 4);
    });
  });
});
