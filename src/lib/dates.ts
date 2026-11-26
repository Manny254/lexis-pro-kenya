const EAT_TZ = 'Africa/Nairobi';

export function formatKenyanDate(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input.includes('T') ? input : `${input}T00:00:00`) : input;
  if (Number.isNaN(date.getTime())) return String(input);
  const parts = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: EAT_TZ,
  }).formatToParts(date);

  const get = (type: string) => parts.find(p => p.type === type)?.value || '';
  return `${get('weekday')} ${get('day')} ${get('month')} ${get('year')}`;
}

export function formatEATDateTime(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return String(input);
  const datePart = formatKenyanDate(date);
  const timePart = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: EAT_TZ,
  }).format(date);
  return `${datePart}, ${timePart} EAT`;
}

export function formatEATTime(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return String(input);
  const timePart = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: EAT_TZ,
  }).format(date);
  return `${timePart} EAT`;
}

export function getDaysUntil(dateStr: string): number {
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return Math.ceil((d.getTime() - today.getTime()) / 86400000);
}

export function formatRelativeDays(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days > 1) return `In ${days} days`;
  return `${Math.abs(days)} days ago`;
}

export function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}
