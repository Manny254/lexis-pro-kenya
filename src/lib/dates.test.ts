import { describe, it, expect } from 'vitest';
import {
  formatEATDateTime,
  formatEATTime,
  formatKenyanDate,
  formatRelativeDays,
} from './dates';

describe('dates formatting helpers (EAT)', () => {
  it('formatKenyanDate formats ISO dates in East Africa Time', () => {
    const formatted = formatKenyanDate('2026-04-15');
    expect(formatted).toMatch(/^Wed 15 Apr 2026$/);
  });

  it('formatEATTime formats UTC ISO timestamps in EAT (UTC+3)', () => {
    expect(formatEATTime('2026-04-15T04:40:00Z')).toBe('07:40 EAT');
  });

  it('formatEATDateTime combines Kenyan date and EAT time', () => {
    expect(formatEATDateTime('2026-04-15T04:40:00Z')).toBe('Wed 15 Apr 2026, 07:40 EAT');
  });

  it('formatRelativeDays returns readable diary labels', () => {
    expect(formatRelativeDays(0)).toBe('Today');
    expect(formatRelativeDays(1)).toBe('Tomorrow');
    expect(formatRelativeDays(-1)).toBe('Yesterday');
    expect(formatRelativeDays(4)).toBe('In 4 days');
    expect(formatRelativeDays(-3)).toBe('3 days ago');
  });
});
