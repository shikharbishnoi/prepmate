export {
  PERMISSIONS,
  SENSITIVE_PERMISSIONS,
  ROLES,
  ROLE_PERMISSION_MATRIX,
  ROLE_DEFINITIONS,
  PERMISSION_DEFINITIONS,
  resolvePermissionsForRoles,
  can,
  isSensitivePermission,
  computePermissionDiff,
} from './permissions.js';

export type {
  PermissionSlug,
  RoleSlug,
  RoleDefinition,
  PermissionDefinition,
  PermissionDiff,
} from './permissions.js';
