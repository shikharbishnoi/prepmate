import { Controller, Get, Post, Param, Body, UseGuards, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { StudyService } from './study.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Study')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('study')
export class StudyController {
  constructor(private readonly studyService: StudyService) {}

  @Post('enroll/:topicId')
  @ApiOperation({ summary: 'Enroll the current user in a topic for spaced repetition study' })
  enroll(@CurrentUser() user: any, @Param('topicId', ParseIntPipe) topicId: number) {
    return this.studyService.enroll(user.sub, topicId);
  }

  @Get('due')
  @ApiOperation({ summary: 'Get all topics the user is enrolled in that are due for review' })
  getDueTopics(@CurrentUser() user: any) {
    return this.studyService.getDueTopics(user.sub);
  }

  @Post('reviews')
  @ApiOperation({ summary: 'Submit a grade (0-5) for a topic to calculate the next SM-2 interval' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        topicId: { type: 'number' },
        grade: { type: 'number', minimum: 0, maximum: 5 },
      },
      required: ['topicId', 'grade'],
    },
  })
  submitReview(@CurrentUser() user: any, @Body() body: { topicId: number; grade: number }) {
    // In a real app we would use a DTO with class-validator here
    return this.studyService.submitReview(user.sub, body.topicId, body.grade);
  }
}
