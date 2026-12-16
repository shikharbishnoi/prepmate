import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import {
  PERMISSION_DEFINITIONS,
  ROLE_DEFINITIONS,
  ROLE_PERMISSION_MATRIX,
  ROLES,
  computePermissionDiff,
} from '@prepmate/core';

function resolveDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('DATABASE_URL must be set when NODE_ENV is production.');
  }
  return 'postgresql://admin:password123@localhost:5432/learning_platform';
}

async function main() {
  const connectionString = resolveDatabaseUrl();
  const pool = new pg.Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    console.log('Syncing declarative RBAC permissions...');

    await prisma.$transaction(async (tx) => {
      // 1. Upsert all Permission records from @prepmate/core
      const permissionIdBySlug = new Map<string, number>();
      for (const perm of PERMISSION_DEFINITIONS) {
        const record = await tx.permission.upsert({
          where: { slug: perm.slug },
          update: { description: perm.description },
          create: { slug: perm.slug, description: perm.description },
        });
        permissionIdBySlug.set(record.slug, record.id);
      }

      // 2. Upsert all Role records from @prepmate/core
      const roleIdBySlug = new Map<string, number>();
      for (const role of ROLE_DEFINITIONS) {
        const record = await tx.role.upsert({
          where: { slug: role.slug },
          update: { name: role.name, description: role.description },
          create: { slug: role.slug, name: role.name, description: role.description },
        });
        roleIdBySlug.set(record.slug, record.id);
      }

      // 3. Reconcile RolePermission mappings against ROLE_PERMISSION_MATRIX
      for (const roleDef of ROLE_DEFINITIONS) {
        const roleId = roleIdBySlug.get(roleDef.slug);
        if (roleId === undefined) {
          throw new Error(`Missing role record for slug "${roleDef.slug}"`);
        }

        const currentRolePermissions = await tx.rolePermission.findMany({
          where: { roleId },
          include: {
            permission: {
              select: { id: true, slug: true },
            },
          },
        });

        const currentSlugs = currentRolePermissions.map((rp) => rp.permission.slug);
        const targetSlugs = [...ROLE_PERMISSION_MATRIX[roleDef.slug]];
        const diff = computePermissionDiff(currentSlugs, targetSlugs);

        if (!diff.hasChanges) {
          console.log(`[${roleDef.slug}] no changes`);
          continue;
        }

        if (diff.toRemove.length > 0) {
          const removeSet = new Set(diff.toRemove);
          const permissionIdsToRemove = currentRolePermissions
            .filter((rp) => removeSet.has(rp.permission.slug))
            .map((rp) => rp.permissionId);

          await tx.rolePermission.deleteMany({
            where: {
              roleId,
              permissionId: { in: permissionIdsToRemove },
            },
          });
        }

        if (diff.toAdd.length > 0) {
          await tx.rolePermission.createMany({
            data: diff.toAdd.map((slug) => {
              const permissionId = permissionIdBySlug.get(slug);
              if (permissionId === undefined) {
                throw new Error(`Missing permission record for slug "${slug}"`);
              }
              return { roleId, permissionId };
            }),
            skipDuplicates: true,
          });
        }

        console.log(
          `[${roleDef.slug}] added: [${diff.toAdd.join(', ')}], removed: [${diff.toRemove.join(', ')}]`,
        );

        // Conditional version bump: ONLY when role matrix has changed
        const bumpedUsers = await tx.user.updateMany({
          where: {
            roles: {
              some: { roleId },
            },
          },
          data: {
            permissionsVersion: { increment: 1 },
          },
        });

        console.log(
          `[${roleDef.slug}] incremented permissionsVersion for ${bumpedUsers.count} user(s)`,
        );
      }

      // 4. Backfill any existing users without roles to the default 'user' role
      const defaultRoleId = roleIdBySlug.get(ROLES.USER);
      if (defaultRoleId === undefined) {
        throw new Error(`Missing default role "${ROLES.USER}"`);
      }

      const usersWithoutRoles = await tx.user.findMany({
        where: {
          roles: {
            none: {},
          },
        },
        select: { id: true },
      });

      if (usersWithoutRoles.length > 0) {
        await tx.userRole.createMany({
          data: usersWithoutRoles.map((user) => ({
            userId: user.id,
            roleId: defaultRoleId,
          })),
          skipDuplicates: true,
        });
      }

      console.log(
        `Backfilled ${usersWithoutRoles.length} existing user(s) with default '${ROLES.USER}' role.`,
      );
    });

    console.log('Declarative RBAC permissions sync complete.');
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Failed to sync RBAC permissions:', error);
  process.exitCode = 1;
});
