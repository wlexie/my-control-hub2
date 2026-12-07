'use client';

import { useEffect, useRef, useState } from 'react';
import styles from '../referral.module.css';
import { useReferralProgramme } from '../context/ReferralProgrammeContext';
import type { ChangeRequest } from '../types';
import { formatDate, formatDateTime, formatValue } from '../utils/format';
import ConfirmDialog from '../components/ConfirmDialog';
import Person from '../components/Avatar';
import { CheckIcon } from '../components/Icons';

type Tab = 'pending' | 'history';
type Decision = { type: 'approve' | 'reject'; id: string } | null;

const LEAVE_MS = 240;

export default function ReferralApprovals() {
  const { requests, getSetting, getUserName, currentUser, approve, reject } = useReferralProgramme();
  const [tab, setTab] = useState<Tab>('pending');
  const [decision, setDecision] = useState<Decision>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [leavingId, setLeavingId] = useState<string | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
    },
    [],
  );

  const pending = requests.filter((r) => r.status === 'pending');
  const history = requests
    .filter((r) => r.status !== 'pending')
    .sort((a, b) => (b.reviewedAt ?? '').localeCompare(a.reviewedAt ?? ''));

  const selected = decision ? requests.find((r) => r.id === decision.id) : undefined;
  const nameOf = (id: string) => getUserName(id);
  const isYou = (id?: string) => id === currentUser.id;
  const effectiveText = (r: ChangeRequest) =>
    r.effective === 'next-month' && r.effectiveFrom ? `From ${formatDate(r.effectiveFrom)}` : 'Immediately on approval';

  const confirmDecision = () => {
    if (!decision || !selected) return;
    const { id, type } = decision;
    const reason = rejectReason.trim();
    setDecision(null);
    setLeavingId(id); // row slides out first...
    leaveTimer.current = setTimeout(() => {
      if (type === 'approve') approve(id); // ...then moves to History
      else reject(id, reason);
      setLeavingId(null);
      setFreshId(id);
    }, LEAVE_MS);
  };

  return (
    <>
      <div className={styles.toolbar}>
        <div role="tablist" aria-label="Approval views" className={styles.segmented}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'pending'}
            className={`${styles.segBtn} ${tab === 'pending' ? styles.segActive : ''}`}
            onClick={() => setTab('pending')}
          >
            Pending ({pending.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            className={`${styles.segBtn} ${tab === 'history' ? styles.segActive : ''}`}
            onClick={() => setTab('history')}
          >
            History
          </button>
        </div>
        <div className={styles.toolbarNote}>
          Signed in as {currentUser.name}. You can&apos;t approve a change you proposed.
        </div>
      </div>

      {tab === 'pending' ? (
        <section key="pending" className={`${styles.card} ${styles.scrollX}`}>
          {pending.length > 0 ? (
            <table className={styles.table} style={{ minWidth: 980 }}>
              <thead>
                <tr>
                  <th>Setting</th>
                  <th>Change</th>
                  <th>Proposed by</th>
                  <th>Takes effect</th>
                  <th style={{ width: '24%' }}>Reason</th>
                  <th className={styles.right}>Decision</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((r) => {
                  const s = getSetting(r.settingKey);
                  const mine = isYou(r.proposedBy);
                  return (
                    <tr key={r.id} className={`${styles.row} ${leavingId === r.id ? styles.rowLeaving : ''}`}>
                      <td>
                        <div className={styles.settingName}>{s.name}</div>
                        <div className={styles.small}>Unit: {s.kind === 'pct' ? 'percent' : s.kind === 'gbp' ? 'GBP' : s.unit}</div>
                      </td>
                      <td className={styles.nowrap}>
                        <span className={styles.strike}>{formatValue(s, r.from)}</span> <span className={styles.muted}>→</span>{' '}
                        <b>{formatValue(s, r.to)}</b>
                      </td>
                      <td>
                        <Person name={nameOf(r.proposedBy)} isYou={mine} meta={formatDateTime(r.proposedAt)} />
                      </td>
                      <td style={{ fontSize: 13, color: '#374151' }}>{effectiveText(r)}</td>
                      <td style={{ fontSize: 13, color: '#374151' }}>{r.reason}</td>
                      <td className={styles.right}>
                        <div className={styles.actions}>
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.btnSm} ${styles.btnDangerOutline}`}
                            disabled={mine}
                            onClick={() => {
                              setRejectReason('');
                              setDecision({ type: 'reject', id: r.id });
                            }}
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.btnSm} ${styles.btnPrimary}`}
                            disabled={mine}
                            onClick={() => setDecision({ type: 'approve', id: r.id })}
                          >
                            Approve
                          </button>
                        </div>
                        {mine ? <div className={styles.ownNote}>You proposed this. Another user must review it.</div> : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>
                <CheckIcon size={26} strokeWidth={2} />
              </div>
              <div className={styles.emptyTitle}>You&apos;re all caught up</div>
              <div className={styles.muted} style={{ fontSize: 14 }}>
                No setting changes are waiting for approval.
              </div>
              <button type="button" className={styles.linkBtn} onClick={() => setTab('history')}>
                View decided changes
              </button>
            </div>
          )}
        </section>
      ) : (
        <section key="history" className={`${styles.card} ${styles.scrollX}`}>
          <table className={styles.table} style={{ minWidth: 980 }}>
            <thead>
              <tr>
                <th>Setting</th>
                <th>Change</th>
                <th>Proposed by</th>
                <th>Decision</th>
                <th>Reviewed by</th>
                <th style={{ width: '26%' }}>Rejection reason</th>
              </tr>
            </thead>
            <tbody>
              {history.map((r) => {
                const s = getSetting(r.settingKey);
                return (
                  <tr key={r.id} className={`${styles.row} ${freshId === r.id ? styles.rowFresh : ''}`}>
                    <td className={styles.settingName}>{s.name}</td>
                    <td className={styles.nowrap}>
                      <span className={styles.muted}>{formatValue(s, r.from)} →</span> <b>{formatValue(s, r.to)}</b>
                    </td>
                    <td>
                      <Person name={nameOf(r.proposedBy)} isYou={isYou(r.proposedBy)} />
                    </td>
                    <td>
                      <span className={`${styles.pill} ${r.status === 'approved' ? styles.pillLive : styles.pillRejected}`}>
                        {r.status === 'approved' ? 'Approved' : 'Rejected'}
                      </span>
                    </td>
                    <td>
                      {r.reviewedBy ? (
                        <Person
                          name={nameOf(r.reviewedBy)}
                          isYou={isYou(r.reviewedBy)}
                          meta={r.reviewedAt ? formatDateTime(r.reviewedAt) : undefined}
                        />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td style={{ fontSize: 13, color: '#374151' }}>{r.rejectionReason ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {decision && selected ? (
        <ConfirmDialog
          title={decision.type === 'approve' ? 'Approve this change?' : 'Reject this change?'}
          confirmLabel={decision.type === 'approve' ? 'Approve change' : 'Reject change'}
          tone={decision.type === 'approve' ? 'primary' : 'danger'}
          confirmDisabled={decision.type === 'reject' && !rejectReason.trim()}
          onCancel={() => setDecision(null)}
          onConfirm={confirmDecision}
        >
          {(() => {
            const s = getSetting(selected.settingKey);
            return (
              <div className={styles.summary}>
                <div className={styles.settingName}>{s.name}</div>
                <div style={{ marginTop: 4 }}>
                  <span className={styles.muted}>{formatValue(s, selected.from)} →</span>{' '}
                  <b>{formatValue(s, selected.to)}</b>
                </div>
                <div className={styles.small} style={{ marginTop: 6 }}>
                  Proposed by {nameOf(selected.proposedBy)} · {effectiveText(selected)}
                </div>
              </div>
            );
          })()}
          {decision.type === 'reject' ? (
            <div className={styles.field}>
              <label htmlFor="reject-reason" className={styles.label}>
                Reason for rejecting (required)
              </label>
              <textarea
                id="reject-reason"
                rows={3}
                className={styles.textarea}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="This is kept with the change and shown to the proposer"
              />
            </div>
          ) : (
            <div className={styles.dialogBody}>
              The new value goes live {selected.effective === 'next-month' ? 'at the start of next month' : 'as soon as you approve'}.
              This is recorded with your name.
            </div>
          )}
        </ConfirmDialog>
      ) : null}
    </>
  );
}
