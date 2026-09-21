import { Controller, Get, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TopicsService } from './topics.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@ApiTags('Topics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class TopicsController {
  constructor(private readonly topicsService: TopicsService) {}

  @Get('skills/:skillId/topics')
  @ApiOperation({ summary: 'Get all topics for a specific skill ordered by difficulty' })
  async findBySkillId(@Param('skillId', ParseIntPipe) skillId: number) {
    return this.topicsService.findBySkillId(skillId);
  }

  @Get('topics/:id')
  @ApiOperation({ summary: 'Get a specific topic and its items' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.topicsService.findOneWithItems(id);
  }
}
