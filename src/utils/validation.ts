export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function isValidDomain(value: string): boolean {
  const trimmed = value.trim();
  return /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/.test(trimmed);
}

export function isDateRangeValid(startIso: string, endIso: string): boolean {
  if (!startIso || !endIso) return false;
  return startIso <= endIso;
}

const MONTH_INDEX: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Converts either an ISO date ('YYYY-MM-DD') or display date ('Nov 23, 2026')
 * into a canonical 'YYYY-MM-DD' string without timezone drift.
 */
export function toIsoDateString(input: string, fallback = ''): string {
  const trimmed = input.trim();
  if (!trimmed) return fallback;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const displayMatch = trimmed.match(/^([A-Za-z]{3})\s+(\d{1,2}),\s*(\d{4})$/);
  if (displayMatch) {
    const month = MONTH_INDEX[displayMatch[1].toLowerCase()];
    if (month) {
      const day = String(Number(displayMatch[2])).padStart(2, '0');
      return `${displayMatch[3]}-${month}-${day}`;
    }
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getUTCFullYear();
    const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
    const d = String(parsed.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return fallback;
}

/**
 * Formats an ISO ('YYYY-MM-DD') or display date into consistent display format ('Nov 23, 2026').
 */
export function formatDisplayDate(input: string): string {
  const iso = toIsoDateString(input);
  if (!iso) return input;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return input;
  return `${MONTH_NAMES[m - 1]} ${String(d).padStart(2, '0')}, ${y}`;
}

export function addDaysIso(startIso: string, offsetDays: number): string {
  const iso = toIsoDateString(startIso, '2026-12-01');
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function incrementVersion(version?: string): string {
  const match = (version ?? 'v1.0').match(/^v(\d+)\.(\d+)$/i);
  if (!match) return 'v1.1';
  return `v${Number(match[1])}.${Number(match[2]) + 1}`;
}

