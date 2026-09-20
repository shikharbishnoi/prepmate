import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

/**
 * Prisma CLI configuration (Prisma 7+)
 *
 * This file configures the Prisma CLI tools (migrate, validate, studio, etc.).
 * The database URL is specified here for CLI operations like migrations.
 *
 * For the PrismaClient runtime connection, the URL will be passed via
 * the constructor or adapter when we wire Prisma into NestJS.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
