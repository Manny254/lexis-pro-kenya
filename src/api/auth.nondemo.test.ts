import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('auth when VITE_DEMO_MODE is disabled (production default)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_DEMO_MODE', 'false');
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('IS_DEMO_MODE is false when VITE_DEMO_MODE is not "true"', async () => {
    const { IS_DEMO_MODE } = await import('@/config');
    expect(IS_DEMO_MODE).toBe(false);
  });

  it('getDemoAccounts returns an empty list', async () => {
    const { getDemoAccounts } = await import('./auth');
    expect(getDemoAccounts()).toEqual([]);
  });

  it('db.users is empty so no demo credentials exist in memory', async () => {
    const { db } = await import('./store');
    expect(db.users).toEqual([]);
  });

  it.each([
    ['admin@example.test', 'admin123'],
    ['advocate@example.test', 'adv123'],
    ['staff@example.test', 'staff123'],
  ])('signInWithPassword rejects demo credentials (%s)', async (email, password) => {
    const { signInWithPassword } = await import('./auth');
    await expect(signInWithPassword(email, password)).rejects.toThrow(
      /Email or password is incorrect/,
    );
  });
});
