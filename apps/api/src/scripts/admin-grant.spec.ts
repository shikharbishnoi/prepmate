import { describe, it, expect, afterEach } from 'vitest';
import { parseAdminGrantArgs, resolveDatabaseUrl } from './admin-grant.js';

describe('parseAdminGrantArgs', () => {
  it('parses, trims, and lowercases email without --by', () => {
    expect(parseAdminGrantArgs(['  Alice@Example.COM  '])).toEqual({
      email: 'alice@example.com',
      assignedBy: null,
    });
  });

  it('parses email and --by <adminUserId>', () => {
    expect(parseAdminGrantArgs(['alice@example.com', '--by', '42'])).toEqual({
      email: 'alice@example.com',
      assignedBy: 42,
    });
  });

  it('ignores bare "--" separator passed by npm/pnpm', () => {
    expect(parseAdminGrantArgs(['--', 'alice@example.com', '--by', '7'])).toEqual({
      email: 'alice@example.com',
      assignedBy: 7,
    });
  });

  it('throws when email is missing', () => {
    expect(() => parseAdminGrantArgs([])).toThrow('Usage:');
  });

  it('throws when --by value is missing or invalid', () => {
    expect(() => parseAdminGrantArgs(['alice@example.com', '--by'])).toThrow('Missing value');
    expect(() => parseAdminGrantArgs(['alice@example.com', '--by', '0'])).toThrow(
      'positive integer',
    );
    expect(() => parseAdminGrantArgs(['alice@example.com', '--by', 'abc'])).toThrow(
      'positive integer',
    );
  });

  it('throws on unknown flags or extra positional arguments', () => {
    expect(() => parseAdminGrantArgs(['alice@example.com', '--force'])).toThrow('Unknown option');
    expect(() => parseAdminGrantArgs(['alice@example.com', 'extra'])).toThrow(
      'Unexpected positional argument',
    );
  });
});

describe('resolveDatabaseUrl', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('throws in production when DATABASE_URL is missing', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.DATABASE_URL;
    expect(() => resolveDatabaseUrl()).toThrow('DATABASE_URL must be set');
  });

  it('returns DATABASE_URL when set even in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://prod:secret@db.internal:5432/prepmate';
    expect(resolveDatabaseUrl()).toBe('postgresql://prod:secret@db.internal:5432/prepmate');
  });

  it('falls back to localhost outside production when DATABASE_URL is unset', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.DATABASE_URL;
    expect(resolveDatabaseUrl()).toBe(
      'postgresql://admin:password123@localhost:5432/learning_platform',
    );
  });
});
