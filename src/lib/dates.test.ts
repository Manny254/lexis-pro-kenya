import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatEATDateTime,
  formatEATTime,
  formatKenyanDate,
  formatRelativeDays,
} from './dates';

test('formatKenyanDate formats ISO dates in East Africa Time', () => {
  const formatted = formatKenyanDate('2026-04-15');
  assert.match(formatted, /^Wed 15 Apr 2026$/);
});

test('formatEATTime formats UTC ISO timestamps in EAT (UTC+3)', () => {
  assert.equal(formatEATTime('2026-04-15T04:40:00Z'), '07:40 EAT');
});

test('formatEATDateTime combines Kenyan date and EAT time', () => {
  assert.equal(formatEATDateTime('2026-04-15T04:40:00Z'), 'Wed 15 Apr 2026, 07:40 EAT');
});

test('formatRelativeDays returns readable diary labels', () => {
  assert.equal(formatRelativeDays(0), 'Today');
  assert.equal(formatRelativeDays(1), 'Tomorrow');
  assert.equal(formatRelativeDays(-1), 'Yesterday');
  assert.equal(formatRelativeDays(4), 'In 4 days');
  assert.equal(formatRelativeDays(-3), '3 days ago');
});
