'use client';

import { useEffect, useId, useRef, useState } from 'react';
import styles from '../referral.module.css';
import { useReferralProgramme, type SuspendTarget } from '../context/ReferralProgrammeContext';
import type { AllowanceStatus } from '../types';
import { formatDate, formatDateTime } from '../utils/format';
import ConfirmDialog from './ConfirmDialog';
import { ALLOWANCE_STATUS, AllowanceStatusPill, Progress, ReferralStatusPill } from './StatusPill';
import { CloseIcon, LockIcon } from './Icons';

// Customer lookup (BO-06): who referred them, their referrals, allowances by status and
// related transactions. Suspend / reinstate a referrer or code with a reason (BO-05).

const CLOSE_MS = 200;
const ORDER: AllowanceStatus[] = ['held', 'available', 'reserved', 'used', 'expired', 'frozen', 'reversed'];

interface CustomerDrawerProps {
  customerId: string;
  onClose: () => void;
  onOpenCustomer: (id: string) => void;
}

type Pending = { action: 'suspend' | 'reinstate'; target: SuspendTarget } | null;

export default function CustomerDrawer({ customerId, onClose, onOpenCustomer }: CustomerDrawerProps) {
  const { getCustomer, referrals, allowances, transactions, suspend, reinstate } = useReferralProgramme();
  const customer = getCustomer(customerId);
  const [closing, setClosing] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  const [reason, setReason] = useState('');
  const titleId = useId();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const close = () => {
    if (closing) return;
    setClosing(true);
    closeTimer.current = setTimeout(onClose, CLOSE_MS);
  };
  const closeRef = useRef(close);
  closeRef.current = close;
  const pendingRef = useRef(pending);
  pendingRef.current = pending;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pendingRef.current) closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  if (!customer) return null;

  const referrer = customer.referredById ? getCustomer(customer.referredById) : undefined;
  const theirReferrals = referrals.filter((r) => r.referrerId === customer.id);
  const ownAllowances = allowances.filter((a) => a.ownerId === customer.id);
  const ownTransactions = transactions.filter((t) => t.customerId === customer.id).sort((a, b) => b.at.localeCompare(a.at));
  const counts = ORDER.map((s) => ({ status: s, n: ownAllowances.filter((a) => a.status === s).length })).filter((c) => c.n > 0);
  const unusedRewards = ownAllowances.filter((a) => a.source === 'REFERRAL_REWARD' && a.status === 'available').length;
  const isReferrer = !!customer.code;

  const openConfirm = (action: 'suspend' | 'reinstate', target: SuspendTarget) => {
    setReason('');
    setPending({ action, target });
  };
  const confirm = () => {
    if (!pending || !reason.trim()) return;
    if (pending.action === 'suspend') suspend(customer.id, pending.target, reason.trim());
    else reinstate(customer.id, pending.target, reason.trim());
    setPending(null);
  };

  return (
    <>
      <div
        className={`${styles.overlay} ${styles.overlayEnd} ${closing ? styles.overlayClosing : ''}`}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div role="dialog" aria-modal="true" aria-labelledby={titleId} className={`${styles.drawer} ${styles.drawerWide} ${closing ? styles.drawerClosing : ''}`}>
          <div className={styles.drawerHead}>
            <div>
              <div className={styles.small}>Customer lookup</div>
              <h2 id={titleId} className={styles.drawerTitle}>
                {customer.name}
              </h2>
              <div className={styles.small}>
                {customer.id} · {customer.country}
                {customer.onboardedAt ? ` · onboarded ${formatDate(customer.onboardedAt)}` : ' · not onboarded'}
              </div>
            </div>
            <button type="button" aria-label="Close" className={styles.iconBtn} onClick={close}>
              <CloseIcon size={20} />
            </button>
          </div>

          {/* Referrer status and code */}
          {isReferrer ? (
            <div className={styles.lookupGrid}>
              <div className={styles.lookupBox}>
                <div className={styles.lookupLabel}>As a referrer</div>
                <div className={styles.lookupRow}>
                  <span className={`${styles.pill} ${customer.referrerSuspended ? styles.pillRejected : styles.pillLive}`}>
                    {customer.referrerSuspended ? 'Suspended' : 'Active'}
                  </span>
                  {customer.referrerSuspended ? (
                    <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => openConfirm('reinstate', 'referrer')}>
                      Reinstate
                    </button>
                  ) : (
                    <button type="button" className={`${styles.btn} ${styles.btnSm} ${styles.btnDangerOutline}`} onClick={() => openConfirm('suspend', 'referrer')}>
                      Suspend referrer
                    </button>
                  )}
                </div>
                {customer.referrerSuspendedReason ? <div className={styles.small}>Reason: {customer.referrerSuspendedReason}</div> : null}
              </div>
              <div className={styles.lookupBox}>
                <div className={styles.lookupLabel}>Referral code</div>
                <div className={styles.lookupRow}>
                  <span className={styles.code}>{customer.code}</span>
                  <span className={`${styles.pill} ${customer.codeStatus === 'suspended' ? styles.pillRejected : styles.pillLive}`}>
                    {customer.codeStatus === 'suspended' ? 'Suspended' : 'Active'}
                  </span>
                </div>
                <div className={styles.lookupRow}>
                  {customer.codeStatus === 'suspended' ? (
                    <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => openConfirm('reinstate', 'code')}>
                      Reinstate code
                    </button>
                  ) : (
                    <button type="button" className={`${styles.btn} ${styles.btnSm} ${styles.btnDangerOutline}`} onClick={() => openConfirm('suspend', 'code')}>
                      Suspend code
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.tile}>
              <span className={styles.small} style={{ marginTop: 0 }}>
                No referral code yet. Codes are created once a UK customer is onboarded.
              </span>
            </div>
          )}

          {/* Referred by (locked, ATT-03) */}
          <section className={styles.lookupSection}>
            <h3 className={styles.lookupHeading}>Referred by</h3>
            {referrer ? (
              <div className={styles.lookupRow}>
                <button type="button" className={styles.linkBtn} onClick={() => onOpenCustomer(referrer.id)}>
                  {referrer.name}
                </button>
                <span className={styles.code}>{referrer.code}</span>
                <span className={styles.lockNote}>
                  <LockIcon size={14} /> Locked at registration
                </span>
              </div>
            ) : (
              <div className={styles.muted} style={{ fontSize: 14 }}>
                Not referred
              </div>
            )}
          </section>

          {/* Their referrals */}
          {isReferrer ? (
            <section className={styles.lookupSection}>
              <h3 className={styles.lookupHeading}>Their referrals ({theirReferrals.length})</h3>
              {theirReferrals.length === 0 ? (
                <div className={styles.muted} style={{ fontSize: 14 }}>
                  No referrals yet.
                </div>
              ) : (
                <div className={styles.miniList}>
                  {theirReferrals.map((r) => {
                    const referee = getCustomer(r.refereeId);
                    return (
                      <div key={r.id} className={styles.miniRow}>
                        <button type="button" className={styles.linkBtn} onClick={() => onOpenCustomer(r.refereeId)}>
                          {referee?.name ?? r.refereeId}
                        </button>
                        <ReferralStatusPill status={r.status} />
                        <Progress value={r.rewardsIssued} />
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : null}

          {/* Allowances by status */}
          <section className={styles.lookupSection}>
            <h3 className={styles.lookupHeading}>Discount allowances</h3>
            {ownAllowances.length === 0 ? (
              <div className={styles.muted} style={{ fontSize: 14 }}>
                No allowances.
              </div>
            ) : (
              <>
                <div className={styles.chipRow}>
                  {counts.map((c) => (
                    <span key={c.status} className={`${styles.pill} ${ALLOWANCE_STATUS[c.status].cls}`}>
                      {ALLOWANCE_STATUS[c.status].label} · {c.n}
                    </span>
                  ))}
                </div>
                <div className={styles.miniList}>
                  {ownAllowances.map((a) => (
                    <div key={a.id} className={styles.miniRow}>
                      <span>
                        {a.source === 'NEW_CUSTOMER' ? 'New-customer' : 'Referral reward'} · up to {a.discountPct.toFixed(2)}%
                        <span className={styles.small}>
                          Issued {formatDate(a.issuedAt)}
                          {a.expiresAt ? ` · expires ${formatDate(a.expiresAt)}` : a.status === 'held' ? ' · in 1-day hold' : ''}
                        </span>
                      </span>
                      <AllowanceStatusPill status={a.status} />
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* Related transactions */}
          <section className={styles.lookupSection}>
            <h3 className={styles.lookupHeading}>Related transactions</h3>
            {ownTransactions.length === 0 ? (
              <div className={styles.muted} style={{ fontSize: 14 }}>
                No GBP → KES transfers in this sample.
              </div>
            ) : (
              <div className={styles.miniList}>
                {ownTransactions.map((t) => (
                  <div key={t.id} className={styles.miniRow}>
                    <span>
                      £{t.sendGbp.toLocaleString('en-GB')} · {formatDateTime(t.at)}
                      <span className={styles.small}>
                        {t.discountedGbp > 0
                          ? `${t.appliedPct.toFixed(2)}% on £${t.discountedGbp.toLocaleString('en-GB')} · subsidy £${t.subsidyGbp.toFixed(2)}`
                          : 'No discount'}
                        {t.note ? ` · ${t.note}` : ''}
                      </span>
                    </span>
                    <span className={`${styles.pill} ${t.status === 'successful' ? styles.pillLive : styles.pillRejected}`}>
                      {t.status === 'successful' ? 'Successful' : t.status === 'reversed' ? 'Reversed' : 'Failed'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {pending ? (
        <ConfirmDialog
          title={`${pending.action === 'suspend' ? 'Suspend' : 'Reinstate'} ${pending.target === 'referrer' ? `${customer.name} as a referrer` : `code ${customer.code}`}?`}
          confirmLabel={pending.action === 'suspend' ? 'Suspend' : 'Reinstate'}
          tone={pending.action === 'suspend' ? 'danger' : 'primary'}
          confirmDisabled={!reason.trim()}
          onCancel={() => setPending(null)}
          onConfirm={confirm}
        >
          <div className={styles.dialogBody}>
            {pending.action === 'suspend' && pending.target === 'referrer'
              ? `They won't earn new rewards. ${unusedRewards} unused reward${unusedRewards === 1 ? '' : 's'} will be frozen until they're reinstated.`
              : pending.action === 'suspend'
                ? 'New customers won’t be able to register with this code. Referrals already linked to it are not changed.'
                : pending.target === 'referrer'
                  ? 'Frozen rewards become available again, unless they expired in the meantime.'
                  : 'New customers will be able to register with this code again.'}
          </div>
          <div className={styles.field}>
            <label htmlFor={`${titleId}-reason`} className={styles.label}>
              Reason (required)
            </label>
            <textarea
              id={`${titleId}-reason`}
              rows={3}
              className={styles.textarea}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="This is recorded in the audit log"
            />
          </div>
        </ConfirmDialog>
      ) : null}
    </>
  );
}
