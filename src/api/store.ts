import { IS_DEMO_MODE } from '@/config';
import { DEMO_USERS } from '@/data/demoUsers';
import {
  FIRM_INFO,
  SEED_AUDIT_LOGS,
  SEED_CASES,
  SEED_CLIENTS,
  SEED_CONSENT_RECORDS,
  SEED_DOCUMENTS,
  SEED_HEARINGS,
  SEED_INVITATIONS,
  SEED_LEADS,
  SEED_MESSAGES,
  SEED_PAST_EXPORTS,
  SEED_SESSIONS,
  SEED_TASKS,
  SEED_TEAM_MEMBERS,
} from '@/data/seed';
import type {
  AuditAction,
  AuditChainStatus,
  AuditLogEntry,
  Case,
  Client,
  ConsentRecord,
  Document,
  ExportRecord,
  Hearing,
  Lead,
  Message,
  PendingInvitation,
  ScheduledDestructiveAction,
  Task,
  TeamMember,
  User,
  UserRole,
  UserSession,
} from '@/types';

export interface StoredUser extends User {
  password: string;
  recoveryCodes: string[];
  totpSecret: string;
  onboarded: boolean;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export const db = {
  firmName: FIRM_INFO.name,
  firmAddress: FIRM_INFO.address,
  firmPhone: FIRM_INFO.phone,
  firmEmail: FIRM_INFO.email,
  users: IS_DEMO_MODE
    ? DEMO_USERS.map((u, idx): StoredUser => ({
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role,
        lskNumber: u.lskNumber,
        password: u.password,
        totpSecret: `JBSWY3DPEHPK3PXP${idx + 1}`,
        recoveryCodes: Array.from({ length: 10 }, (_, i) =>
          `REC-${String(idx + 1).padStart(2, '0')}${String(i + 1).padStart(2, '0')}-${((idx + 3) * (i + 7) * 137)
            .toString(36)
            .toUpperCase()
            .padStart(4, '0')
            .slice(0, 4)}`,
        ),
        onboarded: false,
      }))
    : ([] as StoredUser[]),
  clients: clone<Client[]>(SEED_CLIENTS),
  cases: clone<Case[]>(SEED_CASES),
  hearings: clone<Hearing[]>(SEED_HEARINGS),
  documents: clone<Document[]>(SEED_DOCUMENTS),
  tasks: clone<Task[]>(SEED_TASKS),
  messages: clone<Message[]>(SEED_MESSAGES),
  leads: clone<Lead[]>(SEED_LEADS),
  consentRecords: clone<ConsentRecord[]>(SEED_CONSENT_RECORDS),
  teamMembers: clone<TeamMember[]>(SEED_TEAM_MEMBERS),
  invitations: clone<PendingInvitation[]>(SEED_INVITATIONS),
  auditLogs: clone<AuditLogEntry[]>(SEED_AUDIT_LOGS),
  chainStatus: {
    verified: true,
    lastCheckedAt: new Date().toISOString(),
  } as AuditChainStatus,
  pastExports: clone<ExportRecord[]>(SEED_PAST_EXPORTS),
  sessions: clone<UserSession[]>(SEED_SESSIONS),
  scheduledAction: null as ScheduledDestructiveAction | null,
  currentUserId: null as string | null,
  failedAttempts: 0,
  lockoutUntil: 0,
};

export const wait = (ms = 90) => new Promise<void>(resolve => setTimeout(resolve, ms));

function computeShortDigest(seed: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < seed.length; i += 1) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function getActiveActor(): { name: string; email: string; role?: UserRole } {
  const u = db.users.find(x => x.id === db.currentUserId);
  return u ? { name: u.name, email: u.email, role: u.role } : { name: 'Public intake', email: 'system@example.test' };
}

export function appendAudit(
  action: AuditAction,
  recordLabel: string,
  recordType: string,
  actor?: { name: string; email: string; role?: UserRole },
) {
  const who = actor || getActiveActor();
  const isSystem = who.email.toLowerCase() === 'system@example.test';
  const matchedMember = db.teamMembers.find(m => m.email.toLowerCase() === who.email.toLowerCase());
  const matchedUser = db.users.find(u => u.email.toLowerCase() === who.email.toLowerCase());
  const resolvedRole: UserRole | undefined = isSystem
    ? undefined
    : who.role || matchedUser?.role || matchedMember?.role || 'staff';
  const timestamp = new Date().toISOString();
  const prevHash = db.auditLogs[0]?.hashPreview || '0000000000000000';
  const hashPreview = computeShortDigest(`${prevHash}|${who.email}|${action}|${recordLabel}|${recordType}|${timestamp}`);

  const entry: AuditLogEntry = {
    id: `aud_${Math.random().toString(36).slice(2, 9)}`,
    actorName: who.name,
    actorEmail: who.email,
    actorRole: resolvedRole,
    action,
    recordLabel,
    recordType,
    timestamp,
    hashPreview,
  };
  db.auditLogs = [entry, ...db.auditLogs];
}

export function generateRecoveryCodes(): string[] {
  return Array.from({ length: 10 }, () => {
    const a = Math.random().toString(36).substring(2, 6).toUpperCase();
    const b = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `REC-${a}-${b}`;
  });
}

export function roleLabel(role: UserRole): string {
  if (role === 'admin') return 'Admin';
  if (role === 'attorney') return 'Advocate';
  return 'Staff';
}
