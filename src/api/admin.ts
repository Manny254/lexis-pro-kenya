import { appendAudit, db, generateRecoveryCodes, roleLabel, wait } from '@/api/store';
import type {
  AuditChainStatus,
  AuditLogEntry,
  ExportRecord,
  PendingInvitation,
  ScheduledDestructiveAction,
  TeamMember,
  UserRole,
  UserSession,
} from '@/types';

// Team & Invitations
export async function listTeamMembers(): Promise<TeamMember[]> {
  await wait(80);
  return [...db.teamMembers];
}

export async function listInvitations(): Promise<PendingInvitation[]> {
  await wait(70);
  return db.invitations.filter(i => i.status === 'Pending');
}

export async function inviteTeamMember(email: string, role: UserRole): Promise<PendingInvitation> {
  await wait(120);
  const cleanEmail = email.trim().toLowerCase();
  if (db.teamMembers.some(m => m.email.toLowerCase() === cleanEmail && m.status === 'Active')) {
    throw new Error('This email address is already an active member of the firm.');
  }
  const expires = new Date();
  expires.setDate(expires.getDate() + 7);
  const inv: PendingInvitation = {
    id: `inv_${Math.random().toString(36).slice(2, 8)}`,
    email: cleanEmail,
    role,
    sentAt: new Date().toISOString(),
    expiresAt: expires.toISOString().split('T')[0],
    token: `inv-${Math.random().toString(36).slice(2, 10)}`,
    status: 'Pending',
  };
  db.invitations = [inv, ...db.invitations];
  appendAudit('Invited member', `${cleanEmail} (${roleLabel(role)})`, 'Team');
  return inv;
}

export async function resendInvitation(id: string): Promise<PendingInvitation> {
  await wait(100);
  const idx = db.invitations.findIndex(i => i.id === id);
  if (idx === -1) throw new Error('Invitation not found.');
  db.invitations[idx] = { ...db.invitations[idx], sentAt: new Date().toISOString() };
  appendAudit('Invited member', `Resent to ${db.invitations[idx].email}`, 'Team');
  return db.invitations[idx];
}

export async function revokeInvitation(id: string): Promise<void> {
  await wait(90);
  const target = db.invitations.find(i => i.id === id);
  db.invitations = db.invitations.map(i => (i.id === id ? { ...i, status: 'Revoked' } : i));
  if (target) appendAudit('Updated record', `Revoked invite for ${target.email}`, 'Team');
}

function activeAdminCount(): number {
  return db.teamMembers.filter(m => m.role === 'admin' && m.status === 'Active').length;
}

export async function changeMemberRole(memberId: string, nextRole: UserRole): Promise<TeamMember> {
  await wait(110);
  const idx = db.teamMembers.findIndex(m => m.id === memberId);
  if (idx === -1) throw new Error('Member not found.');
  const current = db.teamMembers[idx];
  if (current.role === 'admin' && nextRole !== 'admin' && current.status === 'Active' && activeAdminCount() <= 1) {
    throw new Error('Every firm needs at least one admin.');
  }
  const updated = { ...current, role: nextRole };
  db.teamMembers[idx] = updated;
  const u = db.users.find(x => x.id === memberId);
  if (u) u.role = nextRole;
  appendAudit('Changed role', `${updated.name} → ${roleLabel(nextRole)}`, 'Team');
  return updated;
}

export async function deactivateMember(memberId: string): Promise<TeamMember> {
  await wait(110);
  const idx = db.teamMembers.findIndex(m => m.id === memberId);
  if (idx === -1) throw new Error('Member not found.');
  const current = db.teamMembers[idx];
  if (current.role === 'admin' && activeAdminCount() <= 1) {
    throw new Error('Every firm needs at least one admin.');
  }
  const updated: TeamMember = { ...current, status: 'Inactive' };
  db.teamMembers[idx] = updated;
  appendAudit('Deactivated member', updated.name, 'Team');
  return updated;
}

export async function reactivateMember(memberId: string): Promise<TeamMember> {
  await wait(110);
  const idx = db.teamMembers.findIndex(m => m.id === memberId);
  if (idx === -1) throw new Error('Member not found.');
  const updated: TeamMember = { ...db.teamMembers[idx], status: 'Active' };
  db.teamMembers[idx] = updated;
  appendAudit('Updated record', `Reactivated ${updated.name}`, 'Team');
  return updated;
}

// Audit Log (Read-only)
export async function listAuditLogs(filters?: {
  actor?: string;
  action?: string;
  range?: 'all' | 'today' | '7d' | '30d';
}): Promise<AuditLogEntry[]> {
  await wait(80);
  const now = Date.now();
  return db.auditLogs.filter(entry => {
    if (filters?.actor && filters.actor !== 'ALL' && entry.actorName !== filters.actor) return false;
    if (filters?.action && filters.action !== 'ALL' && entry.action !== filters.action) return false;
    if (filters?.range && filters.range !== 'all') {
      const ts = new Date(entry.timestamp).getTime();
      if (filters.range === 'today') {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        if (ts < start.getTime()) return false;
      } else if (filters.range === '7d') {
        if (now - ts > 7 * 86400_000) return false;
      } else if (filters.range === '30d') {
        if (now - ts > 30 * 86400_000) return false;
      }
    }
    return true;
  });
}

export async function getAuditChainStatus(): Promise<AuditChainStatus> {
  await wait(60);
  return { ...db.chainStatus };
}

export async function verifyAuditChain(simulateFailure = false): Promise<AuditChainStatus> {
  await wait(160);
  if (simulateFailure) {
    db.chainStatus = {
      verified: false,
      lastCheckedAt: new Date().toISOString(),
      detail: 'Hash link mismatch detected between entry #3 and #4. Export an archive and contact your firm administrator.',
    };
  } else {
    db.chainStatus = {
      verified: true,
      lastCheckedAt: new Date().toISOString(),
    };
  }
  return { ...db.chainStatus };
}

// Export
export async function listPastExports(): Promise<ExportRecord[]> {
  await wait(70);
  return [...db.pastExports];
}

export async function verifyExportReauth(password: string, code: string): Promise<void> {
  await wait(180);
  const user = db.users.find(u => u.id === db.currentUserId);
  if (!user || user.password !== password) {
    throw new Error('Email or password is incorrect.');
  }
  if (!/^\d{6}$/.test(code.trim()) || code.trim() === '000000') {
    throw new Error('That 6-digit code is incorrect.');
  }
}

async function computeSha256Hex(text: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
}

export async function runFirmDataExport(simulateFailure = false): Promise<{
  record: ExportRecord;
  payloadJson: string;
}> {
  await wait(450);
  if (simulateFailure) {
    throw new Error('Could not package export archive due to a temporary interruption.');
  }

  const actor = db.users.find(u => u.id === db.currentUserId);
  const bundle = {
    firmName: db.firmName,
    exportedAt: new Date().toISOString(),
    clients: db.clients,
    cases: db.cases,
    hearings: db.hearings,
    documents: db.documents,
    tasks: db.tasks,
    communications: db.messages,
    leads: db.leads,
    consentRecords: db.consentRecords,
    team: db.teamMembers,
    auditLog: db.auditLogs,
  };
  const payloadJson = JSON.stringify(bundle, null, 2);
  const sha256 = await computeSha256Hex(payloadJson);
  const recordCount =
    db.clients.length +
    db.cases.length +
    db.documents.length +
    db.consentRecords.length +
    db.teamMembers.length +
    db.auditLogs.length;

  const record: ExportRecord = {
    id: `exp_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    runBy: actor?.name || 'Admin',
    sha256,
    recordCount,
  };
  db.pastExports = [record, ...db.pastExports];
  appendAudit('Exported firm data', `Archive (${recordCount} records)`, 'Export');
  return { record, payloadJson };
}

// Account & Security
export async function changeAccountPassword(currentPassword: string, newPassword: string): Promise<void> {
  await wait(160);
  const user = db.users.find(u => u.id === db.currentUserId);
  if (!user || user.password !== currentPassword) {
    throw new Error('Current password is incorrect.');
  }
  if (newPassword.length < 10) {
    throw new Error('New password must be at least 10 characters.');
  }
  user.password = newPassword;
  appendAudit('Updated security', 'Password changed', 'Account');
}

export async function replaceAuthenticatorApp(code: string): Promise<{ secret: string }> {
  await wait(160);
  if (!/^\d{6}$/.test(code.trim()) || code.trim() === '000000') {
    throw new Error('Enter the 6-digit code from your new authenticator app.');
  }
  const user = db.users.find(u => u.id === db.currentUserId);
  const nextSecret = `JBSWY3DPEHPK${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  if (user) user.totpSecret = nextSecret;
  appendAudit('Updated security', 'Authenticator app replaced', 'Account');
  return { secret: nextSecret };
}

export async function regenerateUserRecoveryCodes(): Promise<string[]> {
  await wait(150);
  const user = db.users.find(u => u.id === db.currentUserId);
  const codes = generateRecoveryCodes();
  if (user) user.recoveryCodes = codes;
  appendAudit('Updated security', 'Recovery codes regenerated', 'Account');
  return codes;
}

export async function listUserSessions(): Promise<UserSession[]> {
  await wait(70);
  return [...db.sessions];
}

export async function signOutUserSession(sessionId: string): Promise<UserSession[]> {
  await wait(100);
  const target = db.sessions.find(s => s.id === sessionId);
  db.sessions = db.sessions.filter(s => s.id !== sessionId);
  if (target) appendAudit('Signed out', target.device, 'Session');
  return [...db.sessions];
}

// Irreversible actions (48h waiting period)
export async function getScheduledDestructiveAction(): Promise<ScheduledDestructiveAction | null> {
  await wait(50);
  return db.scheduledAction ? { ...db.scheduledAction } : null;
}

export async function scheduleDestructiveAction(
  type: 'delete_firm' | 'remove_last_admin',
  targetLabel: string,
): Promise<ScheduledDestructiveAction> {
  await wait(140);
  const actor = db.users.find(u => u.id === db.currentUserId);
  const executesAt = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
  db.scheduledAction = {
    id: `act_${Math.random().toString(36).slice(2, 8)}`,
    type,
    targetLabel,
    scheduledFor: executesAt,
    requestedBy: actor?.name || 'Admin',
  };
  appendAudit('Scheduled irreversible action', targetLabel, 'Firm');
  return { ...db.scheduledAction };
}

export async function cancelScheduledDestructiveAction(): Promise<void> {
  await wait(100);
  if (db.scheduledAction) {
    appendAudit('Cancelled irreversible action', db.scheduledAction.targetLabel, 'Firm');
  }
  db.scheduledAction = null;
}

export async function requestLostAuthenticatorReview(email: string): Promise<{ reference: string; notifiedAdmins: number }> {
  await wait(180);
  const admins = db.teamMembers.filter(m => m.role === 'admin' && m.status === 'Active').length;
  appendAudit('Updated security', `Lost-authenticator request for ${email}`, 'Account', {
    name: email,
    email,
  });
  return {
    reference: `REC-REQ-${Math.floor(1000 + Math.random() * 9000)}`,
    notifiedAdmins: Math.max(admins, 1),
  };
}
