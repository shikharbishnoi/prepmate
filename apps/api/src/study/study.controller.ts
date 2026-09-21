import { Controller, Get, Post, Param, Body, UseGuards, ParseIntPipe } from '@nestjs/common';
import { StudyService } from './study.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@UseGuards(JwtAuthGuard)
@Controller('study')
export class StudyController {
  constructor(private readonly studyService: StudyService) {}

  @Post('enroll/:topicId')
  enroll(@CurrentUser() user: any, @Param('topicId', ParseIntPipe) topicId: number) {
    return this.studyService.enroll(user.sub, topicId);
  }

  @Get('due')
  getDueTopics(@CurrentUser() user: any) {
    return this.studyService.getDueTopics(user.sub);
  }

  @Post('reviews')
  submitReview(@CurrentUser() user: any, @Body() body: { topicId: number; grade: number }) {
    // In a real app we would use a DTO with class-validator here
    return this.studyService.submitReview(user.sub, body.topicId, body.grade);
  }
}
