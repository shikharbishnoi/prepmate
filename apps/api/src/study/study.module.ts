import { Module } from '@nestjs/common';
import { StudyService } from './study.service.js';
import { StudyController } from './study.controller.js';

@Module({
  providers: [StudyService],
  controllers: [StudyController],
})
export class StudyModule {}
