import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { ROLES } from '@prepmate/core';

export interface AdminGrantArgs {
  email: string;
  assignedBy: number | null;
}

export function resolveDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('DATABASE_URL must be set when NODE_ENV is production.');
  }
  return 'postgresql://admin:password123@localhost:5432/learning_platform';
}

export function parseAdminGrantArgs(rawArgs: string[]): AdminGrantArgs {
  const args = rawArgs.filter((arg) => arg !== '--');
  let email: string | undefined;
  let assignedBy: number | null = null;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--by') {
      const value = args[i + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('Missing value for --by <adminUserId>');
      }
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error(`Invalid --by adminUserId "${value}": must be a positive integer.`);
      }
      assignedBy = parsed;
      i += 1;
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (!email) {
      email = arg.trim().toLowerCase();
    } else {
      throw new Error(`Unexpected positional argument: ${arg}`);
    }
  }

  if (!email) {
    throw new Error('Usage: admin:grant <email> [--by <adminUserId>]');
  }

  return { email, assignedBy };
}

async function main() {
  const { email, assignedBy } = parseAdminGrantArgs(process.argv.slice(2));
  const connectionString = resolveDatabaseUrl();

  const pool = new pg.Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          emailVerifiedAt: true,
          permissionsVersion: true,
        },
      });

      if (!user) {
        throw new Error(`Cannot grant admin role: user with email "${email}" does not exist.`);
      }

      if (!user.emailVerifiedAt) {
        throw new Error(
          `Cannot grant admin role: user "${email}" (id=${user.id}) does not have a verified email (emailVerifiedAt is null).`,
        );
      }

      const adminRole = await tx.role.findUnique({
        where: { slug: ROLES.ADMIN },
        select: { id: true, slug: true },
      });

      if (!adminRole) {
        throw new Error(
          `Admin role "${ROLES.ADMIN}" does not exist in database. Run seed:permissions first.`,
        );
      }

      const existingRole = await tx.userRole.findUnique({
        where: {
          userId_roleId: {
            userId: user.id,
            roleId: adminRole.id,
          },
        },
        select: {
          assignedBy: true,
        },
      });

      if (existingRole) {
        return {
          id: user.id,
          email: user.email,
          permissionsVersion: user.permissionsVersion,
          assignedBy: existingRole.assignedBy,
          alreadyGranted: true,
        };
      }

      await tx.userRole.create({
        data: {
          userId: user.id,
          roleId: adminRole.id,
          assignedBy,
        },
      });

      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          permissionsVersion: { increment: 1 },
        },
        select: {
          id: true,
          email: true,
          permissionsVersion: true,
        },
      });

      return {
        ...updatedUser,
        assignedBy,
        alreadyGranted: false,
      };
    });

    const assignedByDisplay =
      result.assignedBy !== null ? String(result.assignedBy) : 'null (manual CLI bootstrap)';

    const header = result.alreadyGranted
      ? `User '${result.email}' already holds '${ROLES.ADMIN}' role (no-op):`
      : `Granted '${ROLES.ADMIN}' role successfully:`;

    console.log(
      [
        header,
        `  userId: ${result.id}`,
        `  email: ${result.email}`,
        `  assignedBy: ${assignedByDisplay}`,
        `  permissionsVersion: ${result.permissionsVersion}`,
      ].join('\n'),
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('admin-grant.ts');

if (isDirectExecution) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Error: ${message}`);
    process.exitCode = 1;
  });
}
