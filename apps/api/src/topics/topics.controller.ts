import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { TopicsService } from './topics.service.js';

@Controller()
export class TopicsController {
  constructor(private readonly topicsService: TopicsService) {}

  @Get('skills/:skillId/topics')
  async findBySkillId(@Param('skillId', ParseIntPipe) skillId: number) {
    return this.topicsService.findBySkillId(skillId);
  }

  @Get('topics/:id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.topicsService.findOneWithItems(id);
  }
}
