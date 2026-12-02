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
