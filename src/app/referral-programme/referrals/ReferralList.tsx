'use client';

import { useMemo, useState } from 'react';
import styles from '../referral.module.css';
import { useReferralProgramme } from '../context/ReferralProgrammeContext';
import type { ReferralStatus } from '../types';
import { formatDate } from '../utils/format';
import { downloadCsv } from '../utils/csv';
import CustomerDrawer from '../components/CustomerDrawer';
import { Progress, REFERRAL_STATUS, ReferralStatusPill } from '../components/StatusPill';
import { DownloadIcon, SearchIcon } from '../components/Icons';

type Filter = 'all' | ReferralStatus;
const STATUSES = Object.keys(REFERRAL_STATUS) as ReferralStatus[];

export default function ReferralList() {
  const { referrals, getCustomer, notify } = useReferralProgramme();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return referrals
      .map((r) => ({ r, referee: getCustomer(r.refereeId), referrer: getCustomer(r.referrerId) }))
      .filter(({ r }) => filter === 'all' || r.status === filter)
      .filter(({ r, referee, referrer }) =>
        !q ||
        r.code.toLowerCase().includes(q) ||
        (referee?.name.toLowerCase().includes(q) ?? false) ||
        (referrer?.name.toLowerCase().includes(q) ?? false) ||
        (referee?.id.toLowerCase().includes(q) ?? false),
      )
      .sort((a, b) => b.r.registeredAt.localeCompare(a.r.registeredAt));
  }, [referrals, getCustomer, filter, query]);

  const counts = useMemo(() => {
    const m = new Map<Filter, number>([['all', referrals.length]]);
    for (const s of STATUSES) m.set(s, referrals.filter((r) => r.status === s).length);
    return m;
  }, [referrals]);

  const exportCsv = () => {
    downloadCsv('referrals.csv', [
      ['Referred customer', 'Customer ID', 'Referrer', 'Code', 'Status', 'Registered', 'Onboarded', 'Window ends', 'Rewards issued'],
      ...rows.map(({ r, referee, referrer }) => [
        referee?.name ?? '',
        r.refereeId,
        referrer?.name ?? '',
        r.code,
        REFERRAL_STATUS[r.status].label,
        formatDate(r.registeredAt),
        r.onboardedAt ? formatDate(r.onboardedAt) : '',
        r.windowEndsAt ? formatDate(r.windowEndsAt) : '',
        `${r.rewardsIssued}/3`,
      ]),
    ]);
    notify('CSV exported. Check your downloads.');
  };

  return (
    <>
      <div className={styles.filterBar}>
        <label className={styles.searchBox}>
          <SearchIcon size={18} stroke="#4B5563" />
          <span className={styles.srOnly}>Search referrals</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by customer, referrer, code or ID"
          />
        </label>
        <div className={styles.filterGroup}>
          <span className={`${styles.pill} ${styles.pillPending}`}>Sample data</span>
          <button type="button" className={styles.btn} onClick={exportCsv} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <DownloadIcon size={18} />
            Export CSV
          </button>
        </div>
      </div>

      <div role="tablist" aria-label="Filter by status" className={styles.chipRow}>
        {(['all', ...STATUSES] as Filter[]).map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={filter === s}
            className={`${styles.chip} ${filter === s ? styles.chipActive : ''}`}
            onClick={() => setFilter(s)}
          >
            {s === 'all' ? 'All' : REFERRAL_STATUS[s].label}
            <span className={styles.chipCount}>{counts.get(s) ?? 0}</span>
          </button>
        ))}
      </div>

      <section className={`${styles.card} ${styles.scrollX}`}>
        <table className={styles.table} style={{ minWidth: 980 }}>
          <thead>
            <tr>
              <th>Referred customer</th>
              <th>Referrer</th>
              <th>Status</th>
              <th>Registered</th>
              <th>Onboarded</th>
              <th>Window ends</th>
              <th>Rewards</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ r, referee, referrer }) => (
              <tr key={r.id} className={styles.row}>
                <td>
                  <button type="button" className={styles.cellLink} onClick={() => setOpenId(r.refereeId)}>
                    {referee?.name ?? r.refereeId}
                  </button>
                  <div className={styles.small}>{r.refereeId}</div>
                </td>
                <td>
                  <button type="button" className={styles.cellLink} onClick={() => setOpenId(r.referrerId)}>
                    {referrer?.name ?? r.referrerId}
                  </button>
                  <div className={styles.small}>
                    <span className={styles.code}>{r.code}</span>
                    {referrer?.referrerSuspended ? ' · suspended' : ''}
                  </div>
                </td>
                <td>
                  <ReferralStatusPill status={r.status} />
                </td>
                <td className={styles.nowrap}>{formatDate(r.registeredAt)}</td>
                <td className={styles.nowrap}>{r.onboardedAt ? formatDate(r.onboardedAt) : '—'}</td>
                <td className={styles.nowrap}>{r.windowEndsAt ? formatDate(r.windowEndsAt) : '—'}</td>
                <td>
                  <Progress value={r.rewardsIssued} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? (
          <div className={styles.muted} style={{ padding: '40px 24px', textAlign: 'center', fontSize: 14 }}>
            No referrals match your search.
          </div>
        ) : null}
      </section>
      <div className={styles.small}>Click a customer or referrer to open their lookup: referral code, who referred them, allowances and transactions.</div>

      {openId ? <CustomerDrawer key={openId} customerId={openId} onClose={() => setOpenId(null)} onOpenCustomer={(id) => setOpenId(id)} /> : null}
    </>
  );
}
