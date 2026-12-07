'use client';

import { useMemo, useState } from 'react';
import styles from '../referral.module.css';
import { useReferralProgramme } from '../context/ReferralProgrammeContext';
import type { AuditAction } from '../types';
import { formatDateTime } from '../utils/format';
import { downloadCsv } from '../utils/csv';
import Person from '../components/Avatar';
import { DownloadIcon, FilterIcon, SearchIcon } from '../components/Icons';

// BO-07: every proposed, approved and rejected change and every suspension.
// Read-only by design: entries can't be edited or deleted.

const ACTIONS: Record<AuditAction, { label: string; cls: string }> = {
  proposed: { label: 'Proposed', cls: styles.pillPending },
  approved: { label: 'Approved', cls: styles.pillLive },
  rejected: { label: 'Rejected', cls: styles.pillRejected },
  suspended: { label: 'Suspended', cls: styles.pillRejected },
  reinstated: { label: 'Reinstated', cls: styles.pillBlue },
  'programme-on': { label: 'Programme on', cls: styles.pillLive },
  'programme-off': { label: 'Programme off', cls: styles.pillOff },
};

type ActionFilter = 'all' | 'changes' | 'suspensions' | 'programme';
const GROUP: Record<Exclude<ActionFilter, 'all'>, AuditAction[]> = {
  changes: ['proposed', 'approved', 'rejected'],
  suspensions: ['suspended', 'reinstated'],
  programme: ['programme-on', 'programme-off'],
};

export default function AuditLog() {
  const { audit, users, getUserName, currentUser, notify } = useReferralProgramme();
  const [action, setAction] = useState<ActionFilter>('all');
  const [actor, setActor] = useState('all');
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return audit
      .filter((e) => action === 'all' || GROUP[action].includes(e.action))
      .filter((e) => actor === 'all' || e.actorId === actor)
      .filter((e) => !q || [e.entity, e.reason ?? '', e.before ?? '', e.after ?? ''].some((v) => v.toLowerCase().includes(q)));
  }, [audit, action, actor, query]);

  const exportCsv = () => {
    downloadCsv('referral-audit-log.csv', [
      ['When', 'Who', 'Action', 'Item', 'Before', 'After', 'Reason'],
      ...rows.map((e) => [formatDateTime(e.at), getUserName(e.actorId), ACTIONS[e.action].label, e.entity, e.before ?? '', e.after ?? '', e.reason ?? '']),
    ]);
    notify('Audit log exported. Check your downloads.');
  };

  return (
    <>
      <div className={styles.filterBar}>
        <div className={styles.filterGroup}>
          <label className={styles.searchBox}>
            <SearchIcon size={18} stroke="#4B5563" />
            <span className={styles.srOnly}>Search the audit log</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search item, value or reason" />
          </label>
          <label className={styles.selectWrap}>
            <FilterIcon size={18} stroke="#4B5563" />
            <span className={styles.srOnly}>Action</span>
            <select value={action} onChange={(e) => setAction(e.target.value as ActionFilter)}>
              <option value="all">All actions</option>
              <option value="changes">Setting changes</option>
              <option value="suspensions">Suspensions</option>
              <option value="programme">Programme on/off</option>
            </select>
          </label>
          <label className={styles.selectWrap}>
            <span className={styles.srOnly}>Who</span>
            <select value={actor} onChange={(e) => setActor(e.target.value)}>
              <option value="all">Everyone</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="button" className={styles.btn} onClick={exportCsv} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <DownloadIcon size={18} />
          Export CSV
        </button>
      </div>

      <section className={`${styles.card} ${styles.scrollX}`}>
        <table className={styles.table} style={{ minWidth: 1000 }}>
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>Action</th>
              <th>Item</th>
              <th>Change</th>
              <th style={{ width: '28%' }}>Reason</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} className={`${styles.row} ${e.id.startsWith('au-live') ? styles.rowFresh : ''}`}>
                <td className={styles.nowrap} style={{ fontSize: 13 }}>
                  {formatDateTime(e.at)}
                </td>
                <td>
                  <Person name={getUserName(e.actorId)} isYou={e.actorId === currentUser.id} />
                </td>
                <td>
                  <span className={`${styles.pill} ${ACTIONS[e.action].cls}`}>{ACTIONS[e.action].label}</span>
                </td>
                <td className={styles.settingName}>{e.entity}</td>
                <td className={styles.nowrap}>
                  {e.before || e.after ? (
                    <>
                      <span className={styles.muted}>{e.before} →</span> <b>{e.after}</b>
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td style={{ fontSize: 13, color: '#374151' }}>{e.reason ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? (
          <div className={styles.muted} style={{ padding: '40px 24px', textAlign: 'center', fontSize: 14 }}>
            No entries match these filters.
          </div>
        ) : null}
      </section>
      <div className={styles.small}>The audit log is read-only. Entries can&apos;t be edited or deleted.</div>
    </>
  );
}
