import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { SkillsModule } from './skills/skills.module.js';
import { TopicsModule } from './topics/topics.module.js';
import { AuthModule } from './auth/auth.module.js';
import { StudyModule } from './study/study.module.js';

@Module({
  imports: [PrismaModule, SkillsModule, TopicsModule, AuthModule, StudyModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
