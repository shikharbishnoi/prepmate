import { Module } from '@nestjs/common';
import { InterviewsService } from './interviews.service.js';
import { InterviewsController } from './interviews.controller.js';
import { EdgeTtsService } from './providers/edge-tts.service.js';

@Module({
  providers: [InterviewsService, { provide: 'TTS_PROVIDER', useClass: EdgeTtsService }],
  controllers: [InterviewsController],
})
export class InterviewsModule {}
