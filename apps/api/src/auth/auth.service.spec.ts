import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

vi.mock('bcrypt', () => ({
  hash: vi.fn(),
  compare: vi.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;
  let jwtService: JwtService;

  beforeEach(async () => {
    const mockPrismaService = {
      user: {
        create: vi.fn(),
        findUnique: vi.fn(),
      },
    };

    const mockJwtService = {
      signAsync: vi.fn().mockResolvedValue('mock-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);
    jwtService = module.get<JwtService>(JwtService);
  });

  describe('register', () => {
    it('should hash password, create user, and return JWT', async () => {
      // Mock bcrypt
      vi.mocked(bcrypt.hash).mockResolvedValue('hashed-password' as never);

      // Mock prisma create
      vi.mocked(prisma.user.create).mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        name: 'Test',
        passwordHash: 'hashed-password',
        permissionsVersion: 1,
        emailVerifiedAt: null,
        currentStreak: 0,
        longestStreak: 0,
        lastActiveAt: null,
        lastAccessedTopicId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.register('test@example.com', 'password123', 'Test');

      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          email: 'test@example.com',
          name: 'Test',
          passwordHash: 'hashed-password',
        },
      });
      expect(jwtService.signAsync).toHaveBeenCalledWith({ sub: 1, email: 'test@example.com' });
      expect(result).toEqual({ access_token: 'mock-jwt-token' });
    });
  });

  describe('login', () => {
    it('should return JWT if password matches', async () => {
      vi.mocked(prisma.user.findUnique).mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        passwordHash: 'hashed-password',
      } as any);

      vi.mocked(bcrypt.compare).mockResolvedValue(true as never);

      const result = await service.login('test@example.com', 'password123');

      expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: 'test@example.com' } });
      expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'hashed-password');
      expect(jwtService.signAsync).toHaveBeenCalledWith({ sub: 1, email: 'test@example.com' });
      expect(result).toEqual({ access_token: 'mock-jwt-token' });
    });

    it('should throw UnauthorizedException if user not found', async () => {
      vi.mocked(prisma.user.findUnique).mockResolvedValue(null);

      await expect(service.login('test@example.com', 'password123')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if password incorrect', async () => {
      vi.mocked(prisma.user.findUnique).mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        passwordHash: 'hashed-password',
      } as any);

      vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

      await expect(service.login('test@example.com', 'wrongpassword')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
