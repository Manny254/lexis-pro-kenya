import { describe, it, expect } from 'vitest';
import {
  isValidKenyanOrInternationalPhone,
  validatePartnerRequest,
  validatePartnerRequestField,
} from './partnerRequest';

describe('partnerRequest validation', () => {
  it('validates required partner request fields cleanly', () => {
    const errors = validatePartnerRequest({
      firmName: ' ',
      contactName: 'A',
      role: 'Partner',
      email: 'invalid-email',
      phone: '123',
      firmSize: '2 to 5',
      note: '',
    });

    expect(errors.firmName).toBe('Firm name is required.');
    expect(errors.contactName).toBe('Enter your full name.');
    expect(errors.email).toBe('Enter a valid email address.');
    expect(errors.phone).toBe('Enter a valid phone number, e.g. +254 700 000 001.');
    expect(errors.role).toBeUndefined();
    expect(errors.firmSize).toBeUndefined();
    expect(errors.note).toBeUndefined();
  });

  it('accepts a valid synthetic validation programme submission', () => {
    const errors = validatePartnerRequest({
      firmName: 'Chambers of Demo & Associates',
      contactName: 'Amina Waweru',
      role: 'Advocate',
      email: 'amina@example.test',
      phone: '+254 700 000 001',
      firmSize: '2 to 5',
      note: 'Testing daily docket and export tools.',
    });

    expect(errors).toEqual({});
  });

  it('phone helper enforces digit length bounds', () => {
    expect(isValidKenyanOrInternationalPhone('+254 700 000 001')).toBe(true);
    expect(isValidKenyanOrInternationalPhone('0700000001')).toBe(true);
    expect(isValidKenyanOrInternationalPhone('0700')).toBe(false);
  });

  it('note length validation rejects notes exceeding 600 characters', () => {
    const longNote = 'x'.repeat(601);
    expect(validatePartnerRequestField('note', longNote)).toBe(
      'Keep your note under 600 characters.',
    );
  });
});
