import styles from '../referral.module.css';
import type { AllowanceStatus, ReferralStatus } from '../types';

// Status pills for the status models in spec section 5.

export const REFERRAL_STATUS: Record<ReferralStatus, { label: string; cls: string; hint: string }> = {
  registered: { label: 'Registered', cls: styles.pillScheduled, hint: 'Code captured; onboarding in progress' },
  'not-onboarded': { label: 'Not onboarded', cls: styles.pillOff, hint: 'Onboarding or screening failed or was abandoned' },
  onboarded: { label: 'Onboarded', cls: styles.pillLive, hint: '30-day window running' },
  completed: { label: 'Completed', cls: styles.pillBlue, hint: '3 rewards issued' },
  expired: { label: 'Expired', cls: styles.pillOff, hint: 'Window ended before 3 rewards' },
  'cap-reached': { label: 'Cap reached', cls: styles.pillPending, hint: 'Referrer was at the monthly cap; earns no rewards' },
  suspended: { label: 'Suspended', cls: styles.pillRejected, hint: 'Referrer or code suspended' },
};

export const ALLOWANCE_STATUS: Record<AllowanceStatus, { label: string; cls: string }> = {
  held: { label: 'Held', cls: styles.pillScheduled },
  available: { label: 'Available', cls: styles.pillLive },
  reserved: { label: 'Reserved', cls: styles.pillPending },
  used: { label: 'Used', cls: styles.pillBlue },
  expired: { label: 'Expired', cls: styles.pillOff },
  frozen: { label: 'Frozen', cls: styles.pillFrozen },
  reversed: { label: 'Reversed', cls: styles.pillRejected },
};

export function ReferralStatusPill({ status }: { status: ReferralStatus }) {
  const s = REFERRAL_STATUS[status];
  return (
    <span className={`${styles.pill} ${s.cls}`} title={s.hint}>
      {s.label}
    </span>
  );
}

export function AllowanceStatusPill({ status }: { status: AllowanceStatus }) {
  const s = ALLOWANCE_STATUS[status];
  return <span className={`${styles.pill} ${s.cls}`}>{s.label}</span>;
}

/** 0–3 qualifying-transfer progress, as dots. */
export function Progress({ value, max = 3 }: { value: number; max?: number }) {
  return (
    <span className={styles.progress} role="img" aria-label={`${value} of ${max} rewards issued`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`${styles.progressDot} ${i < value ? styles.progressDotOn : ''}`} />
      ))}
      <span className={styles.small} style={{ marginLeft: 6, marginTop: 0 }}>
        {value}/{max}
      </span>
    </span>
  );
}
