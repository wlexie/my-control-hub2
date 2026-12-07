import type { ProgrammeSetting, SettingKey } from '../types';

// "What this changes" preview for the Propose change drawer.
// Money examples use the spec's illustrative figures (section 7.1): 1 GBP = 165.000 KES,
// a £1,500 transfer. Margin floor uses the example margins in section 7.2.

const SAMPLE_RATE = 165;
const SAMPLE_SEND = 1500;
const EXAMPLE_ALLOWANCE = 0.5;

export interface PreviewRow {
  label: string;
  value: string;
}

const gbp = (n: number) => `£${n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const kes = (n: number) => `KES ${Math.round(n).toLocaleString('en-GB')}`;

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** Recipient amount when the discount applies to the first `cap` GBP only (FXD-03). */
function recipientGets(discountPct: number, cap: number): number {
  const discounted = Math.min(cap, SAMPLE_SEND);
  return discounted * SAMPLE_RATE * (1 + discountPct / 100) + (SAMPLE_SEND - discounted) * SAMPLE_RATE;
}

/** Applied discount after the margin-floor check (FXD-04). */
function appliedDiscount(margin: number, floor: number): string {
  const applied = Math.min(EXAMPLE_ALLOWANCE, margin - floor);
  return applied > 0 ? `${applied.toFixed(2)}%` : 'None';
}

export function buildPreview(key: SettingKey, value: number, settings: ProgrammeSetting[]): PreviewRow[] {
  const live = (k: SettingKey) => settings.find((s) => s.key === k)?.value ?? 0;
  switch (key) {
    case 'disc':
      return [
        { label: 'Recipient gets on a £1,500 transfer', value: kes(recipientGets(value, live('cap'))) },
        { label: 'Max subsidy per transfer', value: gbp((live('cap') * value) / 100) },
      ];
    case 'cap':
      return [
        { label: 'Recipient gets on a £1,500 transfer', value: kes(recipientGets(live('disc'), value)) },
        { label: 'Max subsidy per transfer', value: gbp((value * live('disc')) / 100) },
      ];
    case 'floor':
      return [
        { label: 'Normal day (1.40% margin)', value: appliedDiscount(1.4, value) },
        { label: 'Tight day (1.00% margin)', value: appliedDiscount(1.0, value) },
        { label: 'Very tight day (0.60% margin)', value: appliedDiscount(0.6, value) },
      ];
    case 'min':
      return [
        { label: 'A £150 transfer', value: 150 >= value ? 'Qualifies' : 'Doesn’t qualify' },
        { label: 'A £250 transfer', value: 250 >= value ? 'Qualifies' : 'Doesn’t qualify' },
      ];
    case 'ncc':
      return [{ label: 'Discounted transfers per new customer', value: String(value) }];
    case 'nce':
      return [{ label: 'Onboarded 1 Nov, discount expires', value: addDays('2026-11-01', value) }];
    case 'rpr':
      return [{ label: 'Most rewards one referral can earn', value: String(value) }];
    case 'hold':
      return [{ label: 'Transfer succeeds 3 Nov, reward released', value: addDays('2026-11-03', value) }];
    case 'rex':
      return [{ label: 'Released 4 Nov, reward expires', value: addDays('2026-11-04', value) }];
    case 'win':
      return [{ label: 'Onboarded 1 Nov, window closes', value: addDays('2026-11-01', value) }];
    case 'mcap':
      return [{ label: 'Referrals per referrer that earn rewards each month', value: String(value) }];
    case 'bud': {
      // Issued allowances count at their maximum value: cap × discount % (R23).
      const perAllowance = (live('cap') * live('disc')) / 100;
      return [
        { label: 'Allowances it covers at max value', value: perAllowance > 0 ? Math.floor(value / perAllowance).toLocaleString('en-GB') : '—' },
        { label: '75% alert at', value: gbp(value * 0.75) },
        { label: '90% alert at', value: gbp(value * 0.9) },
      ];
    }
    default:
      return [];
  }
}

export function previewNote(key: SettingKey): string {
  if (key === 'floor') return 'Uses a 0.50% allowance and the example margins in spec section 7.2.';
  if (key === 'disc' || key === 'cap' || key === 'bud') {
    return 'Illustrative. Sample rate 1 GBP = 165.000 KES (spec example 7.1). Live quotes use the real rate.';
  }
  return '';
}
