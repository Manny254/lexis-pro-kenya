import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidKenyanOrInternationalPhone,
  validatePartnerRequest,
  validatePartnerRequestField,
} from './partnerRequest';

test('validates required partner request fields cleanly', () => {
  const errors = validatePartnerRequest({
    firmName: ' ',
    contactName: 'A',
    role: 'Partner',
    email: 'invalid-email',
    phone: '123',
    firmSize: '2 to 5',
    note: '',
  });

  assert.equal(errors.firmName, 'Firm name is required.');
  assert.equal(errors.contactName, 'Enter your full name.');
  assert.equal(errors.email, 'Enter a valid email address.');
  assert.equal(errors.phone, 'Enter a valid phone number, e.g. +254 700 000 001.');
  assert.equal(errors.role, undefined);
  assert.equal(errors.firmSize, undefined);
  assert.equal(errors.note, undefined);
});

test('accepts a valid synthetic validation programme submission', () => {
  const errors = validatePartnerRequest({
    firmName: 'Chambers of Demo & Associates',
    contactName: 'Amina Waweru',
    role: 'Advocate',
    email: 'amina@example.test',
    phone: '+254 700 000 001',
    firmSize: '2 to 5',
    note: 'Testing daily docket and export tools.',
  });

  assert.deepEqual(errors, {});
});

test('phone helper enforces digit length bounds', () => {
  assert.equal(isValidKenyanOrInternationalPhone('+254 700 000 001'), true);
  assert.equal(isValidKenyanOrInternationalPhone('0700000001'), true);
  assert.equal(isValidKenyanOrInternationalPhone('0700'), false);
});

test('note length validation rejects notes exceeding 600 characters', () => {
  const longNote = 'x'.repeat(601);
  assert.equal(
    validatePartnerRequestField('note', longNote),
    'Keep your note under 600 characters.',
  );
});
