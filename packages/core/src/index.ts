// @prepmate/core — public API
// Re-export SM-2 and RBAC permissions types and functions

export { SM2Grade } from './sm2/types.js';
export type { SM2GradeValue, SM2ReviewState } from './sm2/types.js';
export { calculateNextReview, createDefaultState, isMastered } from './sm2/sm2-calculator.js';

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
} from './permissions/index.js';
export type {
  PermissionSlug,
  RoleSlug,
  RoleDefinition,
  PermissionDefinition,
  PermissionDiff,
} from './permissions/index.js';
