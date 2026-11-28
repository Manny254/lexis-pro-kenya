import { IS_DEMO_MODE } from '@/config';
import { DEMO_EXPIRED_CODE } from '@/data/demoUsers';
import { appendAudit, db, generateRecoveryCodes, wait } from '@/api/store';
import type { User, UserRole } from '@/types';

export interface SignInChallenge {
  challengeId: string;
  email: string;
  expiresAt: number;
}

export interface DemoAccountInfo {
  label: string;
  email: string;
  password: string;
  role: UserRole;
  description: string;
}

const challenges = new Map<string, { userId: string; email: string; expiresAt: number }>();

export async function getFirmPublicInfo(): Promise<{ name: string; address: string; phone: string; email: string }> {
  await wait(40);
  return {
    name: db.firmName,
    address: db.firmAddress,
    phone: db.firmPhone,
    email: db.firmEmail,
  };
}

export async function getFirmName(): Promise<string> {
  await wait(40);
  return db.firmName;
}

export function getDemoAccounts(): DemoAccountInfo[] {
  if (!IS_DEMO_MODE) return [];
  return db.users.slice(0, 3).map(u => ({
    label: u.role === 'admin' ? 'Admin' : u.role === 'attorney' ? 'Advocate' : 'Staff',
    email: u.email,
    password: u.password,
    role: u.role,
    description:
      u.role === 'admin'
        ? 'Full access including Team, Audit & Export'
        : u.role === 'attorney'
          ? 'Manage clients, cases, calendar & files'
          : 'View clients, calendar, tasks & messages',
  }));
}

export async function signInWithPassword(email: string, password: string): Promise<SignInChallenge> {
  await wait(220);
  const now = Date.now();
  if (db.lockoutUntil > now) {
    const remainingSec = Math.ceil((db.lockoutUntil - now) / 1000);
    const err = new Error(`Too many failed attempts. Try again in ${remainingSec}s.`);
    (err as Error & { lockoutRemaining?: number }).lockoutRemaining = remainingSec;
    throw err;
  }

  const normalized = email.trim().toLowerCase();
  const user = IS_DEMO_MODE
    ? db.users.find(u => u.email.toLowerCase() === normalized && u.password === password)
    : undefined;
  const member = user ? db.teamMembers.find(m => m.email.toLowerCase() === normalized) : null;

  if (!user || (member && member.status === 'Inactive')) {
    db.failedAttempts += 1;
    if (db.failedAttempts >= 5) {
      db.lockoutUntil = Date.now() + 60_000;
      db.failedAttempts = 0;
      const err = new Error('Too many failed attempts. Try again in 60s.');
      (err as Error & { lockoutRemaining?: number }).lockoutRemaining = 60;
      throw err;
    }
    throw new Error('Email or password is incorrect.');
  }

  db.failedAttempts = 0;
  db.lockoutUntil = 0;

  const challengeId = `chl_${Math.random().toString(36).slice(2, 10)}`;
  const expiresAt = Date.now() + 5 * 60 * 1000;
  challenges.set(challengeId, { userId: user.id, email: user.email, expiresAt });

  return { challengeId, email: user.email, expiresAt };
}

export async function verifyTwoFactorCode(
  challengeId: string,
  code: string,
  mode: 'totp' | 'recovery' = 'totp',
): Promise<{ user: User; needsOnboarding: boolean }> {
  await wait(200);
  const ch = challenges.get(challengeId);
  if (!ch) {
    throw new Error('This verification code has expired. Please sign in again.');
  }
  if (Date.now() > ch.expiresAt) {
    challenges.delete(challengeId);
    throw new Error('This verification code has expired. Please sign in again.');
  }

  const user = db.users.find(u => u.id === ch.userId);
  if (!user) {
    throw new Error('Verification failed.');
  }

  const trimmed = code.trim();
  if (mode === 'totp') {
    if (IS_DEMO_MODE && trimmed === DEMO_EXPIRED_CODE) {
      throw new Error('This verification code has expired. Enter the current 6-digit code.');
    }
    if (!/^\d{6}$/.test(trimmed) || trimmed === '000000') {
      throw new Error('That 6-digit code is incorrect.');
    }
  } else {
    const idx = user.recoveryCodes.findIndex(rc => rc.toUpperCase() === trimmed.toUpperCase());
    if (idx === -1) {
      throw new Error('That recovery code is invalid or has already been used.');
    }
    user.recoveryCodes.splice(idx, 1);
  }

  challenges.delete(challengeId);
  db.currentUserId = user.id;
  appendAudit('Signed in', 'Workspace session', 'Session', { name: user.name, email: user.email });

  return {
    user: { id: user.id, email: user.email, name: user.name, role: user.role, lskNumber: user.lskNumber },
    needsOnboarding: !user.onboarded,
  };
}

export async function markUserOnboarded(userId: string): Promise<void> {
  await wait(30);
  const u = db.users.find(x => x.id === userId);
  if (u) u.onboarded = true;
}

export async function signOutCurrentUser(): Promise<void> {
  await wait(60);
  if (db.currentUserId) {
    appendAudit('Signed out', 'Workspace session', 'Session');
    db.currentUserId = null;
  }
}

export async function getInvitationDetails(token: string): Promise<{
  firmName: string;
  email: string;
  role: UserRole;
  token: string;
}> {
  await wait(140);
  if (token === 'expired' || token === 'used') {
    throw new Error('This invitation is no longer valid');
  }
  const found = db.invitations.find(i => i.token === token && i.status === 'Pending');
  if (found) {
    return { firmName: db.firmName, email: found.email, role: found.role, token: found.token };
  }
  if (token === 'demo' || token === 'demo-invite-valid') {
    return {
      firmName: db.firmName,
      email: 'samuel.k@example.test',
      role: 'attorney',
      token,
    };
  }
  throw new Error('This invitation is no longer valid');
}

export async function acceptInvitation(token: string, password: string): Promise<{ email: string; role: UserRole; totpSecret: string }> {
  await wait(180);
  if (token === 'expired' || token === 'used' || password.length < 10) {
    throw new Error('This invitation is no longer valid');
  }
  const inv = db.invitations.find(i => i.token === token && i.status === 'Pending');
  const email = inv?.email || 'samuel.k@example.test';
  const role: UserRole = inv?.role || 'attorney';
  const totpSecret = 'JBSWY3DPEHPK3PXPNEW';

  const existing = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    existing.password = password;
    existing.totpSecret = totpSecret;
  } else {
    const newId = `u_${Math.random().toString(36).slice(2, 7)}`;
    const nameFromEmail = email
      .split('@')[0]
      .split('.')
      .map(s => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ');
    db.users.push({
      id: newId,
      email,
      name: nameFromEmail,
      role,
      password,
      totpSecret,
      recoveryCodes: generateRecoveryCodes(),
      onboarded: false,
    });
    db.teamMembers.push({
      id: newId,
      name: nameFromEmail,
      email,
      role,
      status: 'Active',
      joinedAt: new Date().toISOString().split('T')[0],
    });
  }
  if (inv) inv.status = 'Accepted';
  return { email, role, totpSecret };
}

export async function completeSecuritySetup(input: {
  email: string;
  password: string;
  otpCode: string;
}): Promise<{ user: User; recoveryCodes: string[] }> {
  await wait(200);
  if (!/^\d{6}$/.test(input.otpCode) || input.otpCode === '000000') {
    throw new Error('Enter the 6-digit code from your authenticator app.');
  }
  let user = db.users.find(u => u.email.toLowerCase() === input.email.toLowerCase());
  const codes = generateRecoveryCodes();
  if (!user) {
    const id = `u_${Math.random().toString(36).slice(2, 7)}`;
    user = {
      id,
      email: input.email,
      name: 'New Firm Member',
      role: 'attorney',
      password: input.password,
      totpSecret: 'JBSWY3DPEHPK3PXPNEW',
      recoveryCodes: codes,
      onboarded: true,
    };
    db.users.push(user);
  } else {
    user.password = input.password;
    user.recoveryCodes = codes;
    user.onboarded = true;
  }

  db.currentUserId = user.id;
  appendAudit('Updated security', user.email, 'Account', { name: user.name, email: user.email });

  return {
    user: { id: user.id, email: user.email, name: user.name, role: user.role, lskNumber: user.lskNumber },
    recoveryCodes: codes,
  };
}

export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  await wait(180);
  void email;
  return {
    message: 'If an account exists for that email address, password reset instructions have been sent.',
  };
}

export async function validateResetToken(token: string): Promise<{ valid: boolean }> {
  await wait(100);
  if (token === 'expired' || token === 'invalid') {
    return { valid: false };
  }
  return { valid: true };
}

export async function resetPasswordWithToken(token: string, newPassword: string): Promise<void> {
  await wait(180);
  if (token === 'expired' || token === 'invalid') {
    throw new Error('This reset link has expired.');
  }
  if (newPassword.length < 10) {
    throw new Error('Password must be at least 10 characters.');
  }
}
