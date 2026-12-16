import { describe, it, expect } from 'vitest';
import {
  PERMISSIONS,
  ROLES,
  SENSITIVE_PERMISSIONS,
  ROLE_PERMISSION_MATRIX,
  resolvePermissionsForRoles,
  can,
  isSensitivePermission,
  computePermissionDiff,
  type PermissionSlug,
  type RoleSlug,
} from './permissions.js';

describe('Permissions constants & matrix', () => {
  it('defines the 5 expected permission slugs', () => {
    expect(Object.values(PERMISSIONS).sort()).toEqual([
      'admin.panel',
      'catalog.manage',
      'interview.start',
      'learn.access',
      'study.access',
    ]);
  });

  it('defines the 3 expected role slugs', () => {
    expect(Object.values(ROLES).sort()).toEqual(['admin', 'demo', 'user']);
  });

  it('marks only admin.panel and catalog.manage in SENSITIVE_PERMISSIONS', () => {
    expect(SENSITIVE_PERMISSIONS).toBeInstanceOf(Set);
    expect(Array.from(SENSITIVE_PERMISSIONS).sort()).toEqual(['admin.panel', 'catalog.manage']);
  });

  it('configures ROLE_PERMISSION_MATRIX with expected entitlements', () => {
    expect([...ROLE_PERMISSION_MATRIX[ROLES.USER]].sort()).toEqual(['interview.start']);
    expect([...ROLE_PERMISSION_MATRIX[ROLES.DEMO]].sort()).toEqual([
      'interview.start',
      'learn.access',
      'study.access',
    ]);
    expect([...ROLE_PERMISSION_MATRIX[ROLES.ADMIN]].sort()).toEqual([
      'admin.panel',
      'catalog.manage',
      'interview.start',
      'learn.access',
      'study.access',
    ]);
  });
});

describe('resolvePermissionsForRoles & can', () => {
  it('returns an empty set for zero roles and can() returns false for every permission', () => {
    const resolved = resolvePermissionsForRoles([]);
    expect(resolved).toBeInstanceOf(Set);
    expect(resolved.size).toBe(0);

    for (const perm of Object.values(PERMISSIONS)) {
      expect(can(resolved, perm)).toBe(false);
      expect(can([], perm)).toBe(false);
    }
  });

  it('resolves permissions for the user role', () => {
    const resolved = resolvePermissionsForRoles([ROLES.USER]);
    expect(can(resolved, PERMISSIONS.INTERVIEW_START)).toBe(true);
    expect(can(resolved, PERMISSIONS.LEARN_ACCESS)).toBe(false);
    expect(can(resolved, PERMISSIONS.STUDY_ACCESS)).toBe(false);
    expect(can(resolved, PERMISSIONS.ADMIN_PANEL)).toBe(false);
    expect(can(resolved, PERMISSIONS.CATALOG_MANAGE)).toBe(false);
  });

  it('resolves permissions for the demo role', () => {
    const resolved = resolvePermissionsForRoles([ROLES.DEMO]);
    expect(can(resolved, PERMISSIONS.INTERVIEW_START)).toBe(true);
    expect(can(resolved, PERMISSIONS.LEARN_ACCESS)).toBe(true);
    expect(can(resolved, PERMISSIONS.STUDY_ACCESS)).toBe(true);
    expect(can(resolved, PERMISSIONS.ADMIN_PANEL)).toBe(false);
    expect(can(resolved, PERMISSIONS.CATALOG_MANAGE)).toBe(false);
  });

  it('resolves all 5 permissions for the admin role', () => {
    const resolved = resolvePermissionsForRoles([ROLES.ADMIN]);
    for (const perm of Object.values(PERMISSIONS)) {
      expect(can(resolved, perm)).toBe(true);
    }
  });

  it('combines permissions across multiple roles without duplicates', () => {
    const resolved = resolvePermissionsForRoles([ROLES.USER, ROLES.DEMO]);
    expect(Array.from(resolved).sort()).toEqual([
      'interview.start',
      'learn.access',
      'study.access',
    ]);

    const withAdmin = resolvePermissionsForRoles([ROLES.USER, ROLES.ADMIN]);
    expect(withAdmin.size).toBe(5);
  });

  it('ignores unknown role slugs safely at runtime without throwing', () => {
    const resolved = resolvePermissionsForRoles(['unknown_role' as RoleSlug]);
    expect(resolved.size).toBe(0);
  });

  it('supports both ReadonlySet and readonly array inputs in can()', () => {
    const arr: readonly PermissionSlug[] = [PERMISSIONS.LEARN_ACCESS];
    expect(can(arr, PERMISSIONS.LEARN_ACCESS)).toBe(true);
    expect(can(arr, PERMISSIONS.ADMIN_PANEL)).toBe(false);
  });
});

describe('isSensitivePermission', () => {
  it('returns true for admin.panel and catalog.manage and false for others', () => {
    expect(isSensitivePermission(PERMISSIONS.ADMIN_PANEL)).toBe(true);
    expect(isSensitivePermission(PERMISSIONS.CATALOG_MANAGE)).toBe(true);
    expect(isSensitivePermission(PERMISSIONS.LEARN_ACCESS)).toBe(false);
    expect(isSensitivePermission(PERMISSIONS.STUDY_ACCESS)).toBe(false);
    expect(isSensitivePermission(PERMISSIONS.INTERVIEW_START)).toBe(false);
  });
});

describe('computePermissionDiff', () => {
  it('detects no-op when current and target match (regardless of order)', () => {
    const diff = computePermissionDiff(
      ['study.access', 'learn.access'],
      ['learn.access', 'study.access'],
    );
    expect(diff).toEqual({
      toAdd: [],
      toRemove: [],
      hasChanges: false,
    });
  });

  it('detects purely additive changes', () => {
    const diff = computePermissionDiff(
      ['interview.start'],
      ['interview.start', 'learn.access', 'study.access'],
    );
    expect(diff).toEqual({
      toAdd: ['learn.access', 'study.access'],
      toRemove: [],
      hasChanges: true,
    });
  });

  it('detects purely removal/pruning changes', () => {
    const diff = computePermissionDiff(
      ['interview.start', 'learn.access', 'admin.panel'],
      ['interview.start'],
    );
    expect(diff).toEqual({
      toAdd: [],
      toRemove: ['admin.panel', 'learn.access'],
      hasChanges: true,
    });
  });

  it('detects mixed additive and removal changes', () => {
    const diff = computePermissionDiff(
      ['interview.start', 'old.obsolete'],
      ['interview.start', 'learn.access'],
    );
    expect(diff).toEqual({
      toAdd: ['learn.access'],
      toRemove: ['old.obsolete'],
      hasChanges: true,
    });
  });

  it('handles empty arrays and duplicates cleanly', () => {
    expect(computePermissionDiff([], [])).toEqual({
      toAdd: [],
      toRemove: [],
      hasChanges: false,
    });

    expect(
      computePermissionDiff(
        ['interview.start', 'interview.start'],
        ['interview.start', 'learn.access', 'learn.access'],
      ),
    ).toEqual({
      toAdd: ['learn.access'],
      toRemove: [],
      hasChanges: true,
    });
  });
});
