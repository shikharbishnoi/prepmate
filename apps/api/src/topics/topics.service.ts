import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class TopicsService {
  constructor(private readonly prisma: PrismaService) {}

  async findBySkillId(skillId: number) {
    return this.prisma.topic.findMany({
      where: { skillId },
      orderBy: [{ difficultyTier: 'asc' }, { orderIndex: 'asc' }],
    });
  }

  async findOneWithItems(id: number) {
    const topic = await this.prisma.topic.findUnique({
      where: { id },
      include: {
        items: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!topic) {
      throw new NotFoundException(`Topic with ID ${id} not found`);
    }

    return topic;
  }
}
