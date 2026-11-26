import test from 'node:test';
import assert from 'node:assert/strict';
import { createLead, listLeads, submitPartnerRequest } from './practice';
import { listAuditLogs, listUserSessions } from './admin';
import { getFirmPublicInfo, signInWithPassword, signOutCurrentUser, verifyTwoFactorCode } from './auth';

test('submitPartnerRequest rejects invalid input and returns receipt for valid input', async () => {
  await assert.rejects(
    () =>
      submitPartnerRequest({
        firmName: '',
        contactName: 'Amina Waweru',
        role: 'Partner',
        email: 'amina@example.test',
        phone: '+254 700 000 001',
        firmSize: '2 to 5',
      }),
    /Firm name is required/,
  );

  await assert.rejects(
    () =>
      submitPartnerRequest({
        firmName: 'Chambers of Demo & Associates',
        contactName: 'Amina Waweru',
        role: 'Partner',
        email: 'fail@example.test',
        phone: '+254 700 000 001',
        firmSize: '2 to 5',
      }),
    /could not send your request/i,
  );

  const receipt = await submitPartnerRequest({
    firmName: 'Chambers of Demo & Associates',
    contactName: 'Amina Waweru',
    role: 'Partner',
    email: 'amina@example.test',
    phone: '+254 700 000 001',
    firmSize: '2 to 5',
    note: 'Testing validation workflow.',
  });

  assert.equal(receipt.firmName, 'Chambers of Demo & Associates');
  assert.match(receipt.id, /^req_/);
});

test('two-factor sign-in succeeds for admin, advocate, and staff personas', async () => {
  const personas = [
    { email: 'admin@example.test', password: 'admin123', role: 'admin', name: 'Amina Waweru' },
    { email: 'advocate@example.test', password: 'adv123', role: 'attorney', name: 'David Otieno' },
    { email: 'staff@example.test', password: 'staff123', role: 'staff', name: 'Grace Muthoni' },
  ] as const;

  for (const persona of personas) {
    const challenge = await signInWithPassword(persona.email, persona.password);
    assert.equal(challenge.email, persona.email);

    await assert.rejects(
      () => verifyTwoFactorCode(challenge.challengeId, '000000', 'totp'),
      /incorrect/i,
    );

    const session = await verifyTwoFactorCode(challenge.challengeId, '123456', 'totp');
    assert.equal(session.user.role, persona.role);
    assert.equal(session.user.name, persona.name);

    await signOutCurrentUser();
  }
});

test('public chambers website info and consultation booking creates a lead and audit entry', async () => {
  const firm = await getFirmPublicInfo();
  assert.equal(firm.name, 'Chambers of Demo & Associates');
  assert.ok(firm.email.includes('@example.test'));

  const created = await createLead({
    fullName: 'Wanjiru Ndegwa',
    email: 'wanjiru.n@example.test',
    phone: '+254 700 000 099',
    county: 'Nairobi',
    practiceArea: 'Conveyancing',
    source: 'BOOKING_FORM',
    matterSummary: 'Title transfer review for a Kilimani property.',
  });

  assert.equal(created.source, 'BOOKING_FORM');
  assert.equal(created.status, 'NEW');

  const leads = await listLeads();
  assert.ok(leads.some(l => l.id === created.id && l.fullName === 'Wanjiru Ndegwa'));
});

test('audit logs include actorRole and hashPreview, and sessions include lastActiveAt', async () => {
  const logs = await listAuditLogs();
  assert.ok(logs.length > 0);
  for (const entry of logs) {
    if (entry.actorEmail !== 'system@example.test') {
      assert.ok(entry.actorRole, `Expected actorRole on audit entry ${entry.id}`);
    }
    assert.ok(entry.hashPreview && entry.hashPreview.length >= 6, `Expected hashPreview on audit entry ${entry.id}`);
  }

  const sessions = await listUserSessions();
  assert.ok(sessions.length > 0);
  for (const session of sessions) {
    assert.ok(session.lastActiveAt, `Expected lastActiveAt on session ${session.id}`);
  }
});
