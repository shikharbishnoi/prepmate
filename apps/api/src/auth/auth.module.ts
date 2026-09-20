import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';

@Module({
  imports: [
    JwtModule.register({
      global: true, // Let other modules use JwtService without importing JwtModule
      secret: process.env.JWT_SECRET || 'super-secret-fallback',
      signOptions: { expiresIn: '7d' }, // Generous expiry for personal app
    }),
  ],
  providers: [AuthService],
  controllers: [AuthController],
})
export class AuthModule {}
