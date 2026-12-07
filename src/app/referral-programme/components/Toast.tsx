'use client';

import styles from '../referral.module.css';
import { useReferralProgramme } from '../context/ReferralProgrammeContext';
import { CheckIcon, InfoIcon } from './Icons';

// Slides up from the bottom; auto-hides after 4 seconds (timer lives in the context).
export default function Toast() {
  const { toast, dismissToast } = useReferralProgramme();
  if (!toast) return null;
  return (
    <div key={toast.id} role="status" aria-live="polite" className={styles.toast}>
      {toast.tone === 'success' ? (
        <CheckIcon size={18} stroke="#4ADE80" strokeWidth={2.2} />
      ) : (
        <InfoIcon size={18} stroke="#93C5FD" />
      )}
      <span>{toast.text}</span>
      <button type="button" className={styles.toastDismiss} onClick={dismissToast}>
        Dismiss
      </button>
    </div>
  );
}
