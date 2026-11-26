export type PartnerRole = 'Partner' | 'Advocate' | 'Practice manager' | 'Other';
export type PartnerFirmSize = '1' | '2 to 5' | '6 to 10' | 'More than 10';

export interface PartnerRequestFields {
  firmName: string;
  contactName: string;
  role: PartnerRole;
  email: string;
  phone: string;
  firmSize: PartnerFirmSize;
  note: string;
}

export type PartnerRequestField = keyof PartnerRequestFields;
export type PartnerRequestErrors = Partial<Record<PartnerRequestField, string>>;

export const PARTNER_ROLE_OPTIONS: PartnerRole[] = [
  'Partner',
  'Advocate',
  'Practice manager',
  'Other',
];

export const PARTNER_FIRM_SIZE_OPTIONS: PartnerFirmSize[] = [
  '1',
  '2 to 5',
  '6 to 10',
  'More than 10',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidKenyanOrInternationalPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 9 && digits.length <= 15;
}

export function validatePartnerRequestField(
  field: PartnerRequestField,
  value: string,
): string | undefined {
  const trimmed = value.trim();
  switch (field) {
    case 'firmName':
      if (!trimmed) return 'Firm name is required.';
      if (trimmed.length < 2) return 'Enter the full name of your firm.';
      return undefined;
    case 'contactName':
      if (!trimmed) return 'Your name is required.';
      if (trimmed.length < 2) return 'Enter your full name.';
      return undefined;
    case 'role':
      if (!PARTNER_ROLE_OPTIONS.includes(trimmed as PartnerRole)) {
        return 'Select your role in the firm.';
      }
      return undefined;
    case 'email':
      if (!trimmed) return 'Email address is required.';
      if (!EMAIL_RE.test(trimmed)) return 'Enter a valid email address.';
      return undefined;
    case 'phone':
      if (!trimmed) return 'Phone number is required.';
      if (!isValidKenyanOrInternationalPhone(trimmed)) {
        return 'Enter a valid phone number, e.g. +254 700 000 001.';
      }
      return undefined;
    case 'firmSize':
      if (!PARTNER_FIRM_SIZE_OPTIONS.includes(trimmed as PartnerFirmSize)) {
        return 'Select your firm size.';
      }
      return undefined;
    case 'note':
      if (trimmed.length > 600) {
        return 'Keep your note under 600 characters.';
      }
      return undefined;
  }
}

export function validatePartnerRequest(fields: PartnerRequestFields): PartnerRequestErrors {
  const errors: PartnerRequestErrors = {};
  (Object.keys(fields) as PartnerRequestField[]).forEach(field => {
    const err = validatePartnerRequestField(field, fields[field] ?? '');
    if (err) errors[field] = err;
  });
  return errors;
}
