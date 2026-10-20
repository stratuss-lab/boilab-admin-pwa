import { describe, expect, it } from 'vitest';
import type { User } from 'oidc-client-ts';
import {
  groupsFromUser,
  hasMinimumRole,
  highestRole,
  type StaffRole,
} from '@/lib/auth/rbac';

function userWithGroups(groups: unknown): User {
  return { profile: { 'cognito:groups': groups } } as unknown as User;
}

describe('rbac', () => {
  it('extracts only known staff roles from cognito:groups', () => {
    const user = userWithGroups(['EDITOR', 'random-group', 'ADMIN']);
    expect(groupsFromUser(user)).toEqual(['EDITOR', 'ADMIN']);
  });

  it('returns no groups for a null user or missing claim', () => {
    expect(groupsFromUser(null)).toEqual([]);
    expect(groupsFromUser(userWithGroups(undefined))).toEqual([]);
  });

  it('picks the highest-ranked role', () => {
    expect(highestRole(['REVIEWER', 'ADMIN', 'EDITOR'])).toBe('ADMIN');
    expect(highestRole([])).toBeNull();
  });

  it('enforces the minimum-role hierarchy', () => {
    expect(hasMinimumRole(['ADMIN'], 'EDITOR')).toBe(true);
    expect(hasMinimumRole(['REVIEWER'], 'EDITOR')).toBe(false);
    expect(hasMinimumRole(['SUPER_ADMIN'], 'SUPER_ADMIN')).toBe(true);
    expect(hasMinimumRole([], 'REVIEWER')).toBe(false);
  });

  it('treats unknown groups as not staff', () => {
    const user = userWithGroups(['GUEST', 'CUSTOMER']);
    expect(groupsFromUser(user)).toEqual([]);
    expect(highestRole(groupsFromUser(user))).toBeNull();
    expect(hasMinimumRole(groupsFromUser(user), 'REVIEWER')).toBe(false);
  });

  it('all staff roles rank correctly', () => {
    const roles: StaffRole[] = ['REVIEWER', 'EDITOR', 'ADMIN', 'SUPER_ADMIN'];
    for (let i = 0; i < roles.length; i++) {
      for (let j = i + 1; j < roles.length; j++) {
        expect(hasMinimumRole([roles[j]], roles[i])).toBe(true);
        expect(hasMinimumRole([roles[i]], roles[j])).toBe(false);
      }
    }
  });
});
