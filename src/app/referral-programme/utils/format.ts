import type { ProgrammeSetting } from '../types';

// Fixed time zone so server render and browser render match (avoids hydration warnings).
const TZ = 'Africa/Nairobi';

export function formatValue(setting: Pick<ProgrammeSetting, 'kind' | 'unit'>, value: number): string {
  if (setting.kind === 'pct') return `${value.toFixed(2)}%`;
  if (setting.kind === 'gbp') return `£${value.toLocaleString('en-GB', { maximumFractionDigits: 2 })}`;
  const unit = setting.unit ?? '';
  return `${value} ${value === 1 && unit.endsWith('s') ? unit.slice(0, -1) : unit}`.trim();
}

export function unitLabel(setting: Pick<ProgrammeSetting, 'kind' | 'unit'>): string {
  if (setting.kind === 'pct') return 'percent';
  if (setting.kind === 'gbp') return 'GBP';
  return setting.unit ?? '';
}

export function unitSuffix(setting: Pick<ProgrammeSetting, 'kind' | 'unit'>): string {
  if (setting.kind === 'pct') return '%';
  if (setting.kind === 'gbp') return 'GBP';
  return setting.unit ?? '';
}

export function inputHint(setting: Pick<ProgrammeSetting, 'kind'>): string {
  if (setting.kind === 'pct') return 'Up to 2 decimal places, e.g. 0.50 = half a percent';
  if (setting.kind === 'gbp') return 'Amount in GBP';
  return 'Whole numbers only';
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: TZ,
  });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });
}

export function initials(name: string): string {
  return name.split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

/** Midnight (Nairobi) on the 1st of next month, as ISO. */
export function startOfNextMonth(from: Date = new Date()): string {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1, 0, 0, 0));
  d.setUTCHours(d.getUTCHours() - 3); // UTC+3
  return d.toISOString();
}

/**
 * Validates a typed value against the spec's unit rules (R25) and hard cap (R10a / BO-04).
 * Ranges other than the 1.00% discount cap are not defined yet, so only format is checked.
 */
export function validateDraft(setting: ProgrammeSetting, raw: string): { value?: number; error?: string } {
  const clean = raw.replace(/,/g, '').trim();
  if (!clean) return {};
  if (setting.kind === 'int' && !/^\d+$/.test(clean)) return { error: 'Whole numbers only.' };
  if (setting.kind !== 'int' && !/^\d+(\.\d{1,2})?$/.test(clean)) return { error: 'Use a number with up to 2 decimal places.' };
  const value = Number(clean);
  if (setting.max != null && value > setting.max) {
    return { error: `Can’t be more than ${setting.max.toFixed(2)}%. This is the programme’s hard cap.` };
  }
  if (value === setting.value) return { error: 'This is the same as the live value.' };
  return { value };
}
