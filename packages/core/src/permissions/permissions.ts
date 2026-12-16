/**
 * Feature-slug permissions and RBAC definitions for PrepMate.
 *
 * Pure, framework-free module shared between API, web, and seed scripts.
 */

export const PERMISSIONS = {
  LEARN_ACCESS: 'learn.access',
  STUDY_ACCESS: 'study.access',
  INTERVIEW_START: 'interview.start',
  ADMIN_PANEL: 'admin.panel',
  CATALOG_MANAGE: 'catalog.manage',
} as const;

export type PermissionSlug = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const SENSITIVE_PERMISSIONS: ReadonlySet<PermissionSlug> = new Set<PermissionSlug>([
  PERMISSIONS.ADMIN_PANEL,
  PERMISSIONS.CATALOG_MANAGE,
]);

export const ROLES = {
  USER: 'user',
  ADMIN: 'admin',
  DEMO: 'demo',
} as const;

export type RoleSlug = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_PERMISSION_MATRIX: Record<RoleSlug, readonly PermissionSlug[]> = {
  [ROLES.USER]: [PERMISSIONS.INTERVIEW_START],
  [ROLES.DEMO]: [PERMISSIONS.INTERVIEW_START, PERMISSIONS.LEARN_ACCESS, PERMISSIONS.STUDY_ACCESS],
  [ROLES.ADMIN]: [
    PERMISSIONS.LEARN_ACCESS,
    PERMISSIONS.STUDY_ACCESS,
    PERMISSIONS.INTERVIEW_START,
    PERMISSIONS.ADMIN_PANEL,
    PERMISSIONS.CATALOG_MANAGE,
  ],
} as const;

export interface RoleDefinition {
  slug: RoleSlug;
  name: string;
  description: string;
}

export interface PermissionDefinition {
  slug: PermissionSlug;
  description: string;
}

export const ROLE_DEFINITIONS: readonly RoleDefinition[] = [
  {
    slug: ROLES.USER,
    name: 'User',
    description: 'Default authenticated learner role with access to interview practice.',
  },
  {
    slug: ROLES.DEMO,
    name: 'Demo',
    description: 'Sandboxed demo account with access to learn, study, and interview features.',
  },
  {
    slug: ROLES.ADMIN,
    name: 'Admin',
    description: 'Platform administrator with full feature and catalog management access.',
  },
] as const;

export const PERMISSION_DEFINITIONS: readonly PermissionDefinition[] = [
  {
    slug: PERMISSIONS.LEARN_ACCESS,
    description: 'Access guided learning tracks and topic lessons.',
  },
  {
    slug: PERMISSIONS.STUDY_ACCESS,
    description: 'Access spaced-repetition study queues and recall reviews.',
  },
  {
    slug: PERMISSIONS.INTERVIEW_START,
    description: 'Start and complete mock technical interview sessions.',
  },
  {
    slug: PERMISSIONS.ADMIN_PANEL,
    description: 'Access administrative controls and user/role management.',
  },
  {
    slug: PERMISSIONS.CATALOG_MANAGE,
    description: 'Create, update, and manage skills, topics, and question catalogs.',
  },
] as const;

export interface PermissionDiff {
  toAdd: string[];
  toRemove: string[];
  hasChanges: boolean;
}

/**
 * Resolves the union of permission slugs granted by a list of role slugs.
 * Returns an empty Set when roleSlugs is empty.
 */
export function resolvePermissionsForRoles(roleSlugs: readonly RoleSlug[]): Set<PermissionSlug> {
  const resolved = new Set<PermissionSlug>();

  for (const roleSlug of roleSlugs) {
    if (!Object.hasOwn(ROLE_PERMISSION_MATRIX, roleSlug)) {
      continue;
    }
    for (const permission of ROLE_PERMISSION_MATRIX[roleSlug]) {
      resolved.add(permission);
    }
  }

  return resolved;
}

/**
 * Checks whether a user's resolved permissions include the required permission slug.
 */
export function can(
  userPermissions: ReadonlySet<PermissionSlug> | readonly PermissionSlug[],
  required: PermissionSlug,
): boolean {
  if (userPermissions instanceof Set) {
    return userPermissions.has(required);
  }
  return (userPermissions as readonly PermissionSlug[]).includes(required);
}

/**
 * Returns true if the permission requires heightened verification (e.g., cache bypass).
 */
export function isSensitivePermission(slug: PermissionSlug): boolean {
  return SENSITIVE_PERMISSIONS.has(slug);
}

/**
 * Computes a deterministic diff between currently persisted permission slugs
 * and the declarative target permission slugs for a role.
 */
export function computePermissionDiff(
  currentSlugs: readonly string[],
  targetSlugs: readonly string[],
): PermissionDiff {
  const currentSet = new Set(currentSlugs);
  const targetSet = new Set(targetSlugs);

  const toAdd = Array.from(targetSet)
    .filter((slug) => !currentSet.has(slug))
    .sort();

  const toRemove = Array.from(currentSet)
    .filter((slug) => !targetSet.has(slug))
    .sort();

  return {
    toAdd,
    toRemove,
    hasChanges: toAdd.length > 0 || toRemove.length > 0,
  };
}
