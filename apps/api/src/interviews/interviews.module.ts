import { Module } from '@nestjs/common';
import { InterviewsService } from './interviews.service.js';
import { InterviewsController } from './interviews.controller.js';

@Module({
  providers: [InterviewsService],
  controllers: [InterviewsController],
})
export class InterviewsModule {}
