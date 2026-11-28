import { describe, it, expect } from 'vitest';
import { createLead, listLeads, submitPartnerRequest } from './practice';
import { listAuditLogs, listUserSessions } from './admin';
import { getFirmPublicInfo, signInWithPassword, signOutCurrentUser, verifyTwoFactorCode } from './auth';

describe('practice api (mock data layer)', () => {
  it('submitPartnerRequest rejects invalid input and returns receipt for valid input', async () => {
    await expect(
      submitPartnerRequest({
        firmName: '',
        contactName: 'Amina Waweru',
        role: 'Partner',
        email: 'amina@example.test',
        phone: '+254 700 000 001',
        firmSize: '2 to 5',
      }),
    ).rejects.toThrow(/Firm name is required/);

    await expect(
      submitPartnerRequest({
        firmName: 'Chambers of Demo & Associates',
        contactName: 'Amina Waweru',
        role: 'Partner',
        email: 'fail@example.test',
        phone: '+254 700 000 001',
        firmSize: '2 to 5',
      }),
    ).rejects.toThrow(/could not send your request/i);

    const receipt = await submitPartnerRequest({
      firmName: 'Chambers of Demo & Associates',
      contactName: 'Amina Waweru',
      role: 'Partner',
      email: 'amina@example.test',
      phone: '+254 700 000 001',
      firmSize: '2 to 5',
      note: 'Testing validation workflow.',
    });

    expect(receipt.firmName).toBe('Chambers of Demo & Associates');
    expect(receipt.id).toMatch(/^req_/);
  });

  it('two-factor sign-in succeeds for admin, advocate, and staff personas', async () => {
    const personas = [
      { email: 'admin@example.test', password: 'admin123', role: 'admin', name: 'Amina Waweru' },
      { email: 'advocate@example.test', password: 'adv123', role: 'attorney', name: 'David Otieno' },
      { email: 'staff@example.test', password: 'staff123', role: 'staff', name: 'Grace Muthoni' },
    ] as const;

    for (const persona of personas) {
      const challenge = await signInWithPassword(persona.email, persona.password);
      expect(challenge.email).toBe(persona.email);

      await expect(verifyTwoFactorCode(challenge.challengeId, '000000', 'totp')).rejects.toThrow(
        /incorrect/i,
      );

      const session = await verifyTwoFactorCode(challenge.challengeId, '123456', 'totp');
      expect(session.user.role).toBe(persona.role);
      expect(session.user.name).toBe(persona.name);

      await signOutCurrentUser();
    }
  });

  it('public chambers website info and consultation booking creates a lead and audit entry', async () => {
    const firm = await getFirmPublicInfo();
    expect(firm.name).toBe('Chambers of Demo & Associates');
    expect(firm.email).toContain('@example.test');

    const created = await createLead({
      fullName: 'Wanjiru Ndegwa',
      email: 'wanjiru.n@example.test',
      phone: '+254 700 000 099',
      county: 'Nairobi',
      practiceArea: 'Conveyancing',
      source: 'BOOKING_FORM',
      matterSummary: 'Title transfer review for a Kilimani property.',
    });

    expect(created.source).toBe('BOOKING_FORM');
    expect(created.status).toBe('NEW');

    const leads = await listLeads();
    expect(leads.some(l => l.id === created.id && l.fullName === 'Wanjiru Ndegwa')).toBe(true);
  });

  it('audit logs include actorRole and hashPreview, and sessions include lastActiveAt', async () => {
    const logs = await listAuditLogs();
    expect(logs.length).toBeGreaterThan(0);
    for (const entry of logs) {
      if (entry.actorEmail !== 'system@example.test') {
        expect(entry.actorRole).toBeTruthy();
      }
      expect(entry.hashPreview && entry.hashPreview.length >= 6).toBe(true);
    }

    const sessions = await listUserSessions();
    expect(sessions.length).toBeGreaterThan(0);
    for (const session of sessions) {
      expect(session.lastActiveAt).toBeTruthy();
    }
  });
});
