'use client';

import { useMemo, useState } from 'react';
import styles from '../referral.module.css';
import { useReferralProgramme } from '../context/ReferralProgrammeContext';
import { OVERVIEW_PERIODS, type OverviewPeriod, type PeriodKey, type TopReferrer } from '../data/overviewData';
import { downloadCsv } from '../utils/csv';
import Person from '../components/Avatar';
import {
  AlertIcon,
  CalendarIcon,
  CheckCircleIcon,
  DownloadIcon,
  FilterIcon,
  GiftIcon,
  LinkIcon,
  UserPlusIcon,
} from '../components/Icons';

type CapStatus = 'at' | 'near' | 'under';
type CapFilter = 'all' | CapStatus;

const gbp = (n: number) => `£${n.toLocaleString('en-GB', { maximumFractionDigits: 0 })}`;
const num = (n: number) => n.toLocaleString('en-GB');
const pct = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);
const pctLabel = (part: number, whole: number) => `${pct(part, whole).toFixed(1)}%`;

/** Cap status per R13a: referrals that reached Onboarded this month vs the monthly cap. */
function capStatus(onboarded: number, cap: number): CapStatus {
  if (onboarded >= cap) return 'at';
  if (onboarded >= cap * 0.75) return 'near';
  return 'under';
}
const CAP_LABEL: Record<CapStatus, string> = { at: 'At cap', near: 'Near cap', under: 'Under cap' };
const CAP_CLASS: Record<CapStatus, string> = { at: styles.pillRejected, near: styles.pillPending, under: styles.pillLive };

function delta(current: number, previous: number | undefined, fallback: number): number {
  if (previous === undefined || previous === 0) return fallback;
  return Math.round(((current - previous) / previous) * 100);
}

export default function ReferralOverview() {
  const { getSetting, programmeOn, notify } = useReferralProgramme();
  const [periodKey, setPeriodKey] = useState<PeriodKey>('2026-11');
  const [capFilter, setCapFilter] = useState<CapFilter>('all');

  const period = OVERVIEW_PERIODS.find((p) => p.key === periodKey) as OverviewPeriod;
  const previous = OVERVIEW_PERIODS.find((p) => p.key === period.previousKey);

  // Budget and cap come from the live Settings values, so an approved change shows here too.
  const budgetGbp = getSetting('bud').value;
  const monthlyCap = getSetting('mcap').value;

  const f = period.funnel;
  const kpis = [
    { label: 'Link visits', value: f.visits, d: delta(f.visits, previous?.funnel.visits, period.fallbackDeltas.visits), icon: <LinkIcon size={20} />, ink: '#1F56F0', bg: '#EEF3FF' },
    { label: 'Registered with a code', value: f.registered, d: delta(f.registered, previous?.funnel.registered, period.fallbackDeltas.registered), icon: <UserPlusIcon size={20} />, ink: '#7C3AED', bg: '#F3E8FF' },
    { label: 'Onboarded', value: f.onboarded, d: delta(f.onboarded, previous?.funnel.onboarded, period.fallbackDeltas.onboarded), icon: <CheckCircleIcon size={20} />, ink: '#166534', bg: '#DCFCE7' },
    { label: 'Rewards released', value: period.rewards.released, d: delta(period.rewards.released, previous?.rewards.released, period.fallbackDeltas.released), icon: <GiftIcon size={20} />, ink: '#B45309', bg: '#FFEDD5' },
  ];
  const vsLabel = previous ? `vs ${previous.monthName}` : 'vs previous month';

  const funnelSteps = [
    { label: 'Link visits', value: f.visits, conv: null as string | null },
    { label: 'Registered with a code', value: f.registered, conv: pctLabel(f.registered, f.visits) },
    { label: 'Onboarded', value: f.onboarded, conv: pctLabel(f.onboarded, f.registered) },
    { label: 'First qualifying transfer', value: f.firstQualifying, conv: pctLabel(f.firstQualifying, f.onboarded) },
    { label: '3 qualifying transfers', value: f.threeQualifying, conv: pctLabel(f.threeQualifying, f.firstQualifying) },
  ];

  const used = period.budget.actualGbp + period.budget.reservedGbp;
  const usedPct = pct(used, budgetGbp);
  const budgetState =
    usedPct >= 100
      ? { label: 'Issuance stopped', cls: styles.pillRejected }
      : usedPct >= 90
        ? { label: 'Over 90%', cls: styles.pillRejected }
        : usedPct >= 75
          ? { label: 'Over 75%', cls: styles.pillPending }
          : { label: 'Below 75%', cls: styles.pillLive };

  const chartMax = Math.max(10, ...period.weekly.map((w) => Math.max(w.referrals, w.onboardings)));
  const chartTop = Math.ceil(chartMax / 20) * 20;

  const usageTotal = period.usage.newCustomer.transfers + period.usage.referralReward.transfers;

  const referrers = useMemo(
    () =>
      period.topReferrers
        .map((r) => ({ ...r, status: capStatus(r.onboarded, monthlyCap) }))
        .filter((r) => capFilter === 'all' || r.status === capFilter),
    [period, monthlyCap, capFilter],
  );

  const exportCsv = () => {
    const rows: Array<Array<string | number>> = [
      ['Tuma Referral Programme – activity report', period.label],
      ['Sample data – not from production'],
      [],
      ['Funnel step', 'Count', 'Conversion from previous step'],
      ...funnelSteps.map((s) => [s.label, s.value, s.conv ?? '']),
      [],
      ['Week', 'Referrals', 'Onboardings'],
      ...period.weekly.map((w) => [w.label, w.referrals, w.onboardings]),
      [],
      ['Reward status', 'Count'],
      ['Held', period.rewards.held],
      ['Released', period.rewards.released],
      ['Used', period.rewards.used],
      ['Expired', period.rewards.expired],
      ['Reversed', period.rewards.reversed],
      [],
      ['Budget (GBP)', 'Amount'],
      ['Monthly budget', budgetGbp],
      ['Actual subsidy', period.budget.actualGbp],
      ['Reserved', period.budget.reservedGbp],
      ['Remaining', Math.max(0, budgetGbp - used)],
      [],
      ['Discount source', 'Transfers', 'Subsidy (GBP)'],
      ['New-customer discount', period.usage.newCustomer.transfers, period.usage.newCustomer.subsidyGbp],
      ['Referral rewards', period.usage.referralReward.transfers, period.usage.referralReward.subsidyGbp],
      ['Margin floor – reduced', period.marginFloor.reduced, ''],
      ['Margin floor – withheld', period.marginFloor.withheld, ''],
      ['Clawbacks', period.clawbacks.count, period.clawbacks.valueGbp],
      [],
      ['Referrer', 'Referrals', 'Onboarded', 'Rewards', 'Cap status'],
      ...referrers.map((r) => [r.name, r.referrals, r.onboarded, r.rewards, `${CAP_LABEL[r.status]} (${r.onboarded}/${monthlyCap})`]),
    ];
    downloadCsv(`referral-activity-${period.key}.csv`, rows);
    notify('CSV exported. Check your downloads.');
  };

  return (
    <>
      {!programmeOn ? (
        <div className={styles.warn} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <AlertIcon size={18} />
          The programme is turned off. Referral codes are not being accepted at registration.
        </div>
      ) : null}

      {/* Filters (DSH-06) */}
      <div className={styles.filterBar}>
        <div className={styles.filterGroup}>
          <label className={styles.selectWrap}>
            <CalendarIcon size={18} stroke="#4B5563" />
            <span className={styles.srOnly}>Period</span>
            <select value={periodKey} onChange={(e) => setPeriodKey(e.target.value as PeriodKey)}>
              {OVERVIEW_PERIODS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.selectWrap}>
            <FilterIcon size={18} stroke="#4B5563" />
            <span className={styles.srOnly}>Referrer cap status</span>
            <select value={capFilter} onChange={(e) => setCapFilter(e.target.value as CapFilter)}>
              <option value="all">Status: All</option>
              <option value="at">Status: At cap</option>
              <option value="near">Status: Near cap</option>
              <option value="under">Status: Under cap</option>
            </select>
          </label>
          <span className={`${styles.pill} ${styles.pillPending}`}>Sample data</span>
        </div>
        <button type="button" className={styles.btn} onClick={exportCsv} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <DownloadIcon size={18} />
          Export CSV
        </button>
      </div>

      {/* KPI tiles */}
      <div className={styles.kpiGrid}>
        {kpis.map((k, i) => (
          <div key={k.label} className={`${styles.card} ${styles.kpi}`} style={{ animationDelay: `${i * 50}ms` }}>
            <div className={styles.kpiHead}>
              <span className={styles.iconTile} style={{ background: k.bg, color: k.ink, width: 40, height: 40 }}>
                {k.icon}
              </span>
              {k.label}
            </div>
            <div key={`${period.key}-${k.label}`} className={styles.kpiValue}>
              {num(k.value)}
            </div>
            <div className={styles.kpiDelta}>
              <span className={`${styles.pill} ${k.d >= 0 ? styles.pillLive : styles.pillRejected}`}>
                {k.d >= 0 ? '+' : '−'}
                {Math.abs(k.d)}%
              </span>
              <span className={styles.muted}>{vsLabel}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Funnel (DSH-01) + Budget (DSH-04) */}
      <div className={styles.twoCol}>
        <section className={`${styles.card} ${styles.panel}`}>
          <div className={styles.panelHead}>
            <div>
              <h2 className={styles.cardTitle}>Referral funnel</h2>
              <div className={styles.cardSub}>From link visit to the third qualifying transfer</div>
            </div>
            <div className={styles.small}>Conversion from previous step</div>
          </div>
          <div className={styles.funnel}>
            {funnelSteps.map((s) => (
              <div key={s.label} className={styles.funnelRow}>
                <span className={styles.funnelLabel}>{s.label}</span>
                <div className={styles.track}>
                  <div key={`${period.key}-${s.label}`} className={styles.trackFill} style={{ width: `${Math.max(1, pct(s.value, f.visits))}%` }} />
                </div>
                <span className={styles.funnelValue}>{num(s.value)}</span>
                {s.conv ? <span className={`${styles.pill} ${styles.pillScheduled}`}>{s.conv}</span> : <span className={styles.muted}>—</span>}
              </div>
            ))}
          </div>
          <div className={styles.summaryStrip}>
            <div>
              <div className={styles.stripValue}>{pctLabel(f.threeQualifying, f.visits)}</div>
              <div className={styles.small}>of link visits reach 3 qualifying transfers</div>
            </div>
            <div>
              <div className={styles.stripValue}>{Math.round(pct(f.threeQualifying, f.onboarded))}%</div>
              <div className={styles.small}>
                of onboarded referrals complete all 3 ({f.threeQualifying} of {f.onboarded})
              </div>
            </div>
            <div>
              <div className={styles.stripValue}>{period.medianDaysToFirstTransfer} days</div>
              <div className={styles.small}>median from onboarding to first qualifying transfer</div>
            </div>
          </div>
        </section>

        <section className={`${styles.card} ${styles.panel}`}>
          <div className={styles.panelHead}>
            <div>
              <h2 className={styles.cardTitle}>Subsidy budget · {period.monthName}</h2>
              <div className={styles.cardSub}>Issued allowances count at their maximum value</div>
            </div>
            <span className={`${styles.pill} ${budgetState.cls}`}>{budgetState.label}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            <span className={styles.kpiValue}>{gbp(used)}</span>
            <span className={styles.muted} style={{ fontSize: 14 }}>
              of {gbp(budgetGbp)} used ({usedPct.toFixed(1)}%)
            </span>
          </div>
          <div className={styles.budgetBar} role="img" aria-label={`Budget ${usedPct.toFixed(1)}% used: actual ${gbp(period.budget.actualGbp)}, reserved ${gbp(period.budget.reservedGbp)}`}>
            <div key={`a-${period.key}-${budgetGbp}`} className={styles.budgetActual} style={{ width: `${Math.min(100, pct(period.budget.actualGbp, budgetGbp))}%` }} />
            <div
              key={`r-${period.key}-${budgetGbp}`}
              className={styles.budgetReserved}
              style={{ left: `${Math.min(100, pct(period.budget.actualGbp, budgetGbp))}%`, width: `${Math.max(0, Math.min(100 - pct(period.budget.actualGbp, budgetGbp), pct(period.budget.reservedGbp, budgetGbp)))}%` }}
            />
            {[
              { at: 75, color: '#D97706' },
              { at: 90, color: '#DC2626' },
            ].map((m) => (
              <span key={m.at} className={styles.budgetMarker} style={{ left: `${m.at}%`, background: m.color }}>
                <span style={{ color: m.color }}>{m.at}%</span>
              </span>
            ))}
          </div>
          <div className={styles.legend}>
            {[
              ['#1F56F0', 'Actual subsidy (used)', gbp(period.budget.actualGbp)],
              ['#93B1FA', 'Reserved (issued, not yet used)', gbp(period.budget.reservedGbp)],
              ['#E5E7EB', 'Remaining', gbp(Math.max(0, budgetGbp - used))],
            ].map(([color, label, value]) => (
              <div key={label} className={styles.legendRow}>
                <span className={styles.legendLabel}>
                  <span className={styles.swatch} style={{ background: color }} />
                  {label}
                </span>
                <b>{value}</b>
              </div>
            ))}
          </div>
          <div className={styles.tile}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>Alerts go to Finance and Operations</div>
            <div className={styles.small} style={{ marginTop: 4 }}>
              75% → alert · 90% → alert · 100% → new issuance stops automatically until next month or an approved increase
            </div>
          </div>
        </section>
      </div>

      {/* Weekly trend (DSH-02) + Reward statuses */}
      <div className={styles.twoCol}>
        <section className={`${styles.card} ${styles.panel}`}>
          <div className={styles.panelHead}>
            <div>
              <h2 className={styles.cardTitle}>Referrals and onboardings by week</h2>
              <div className={styles.cardSub}>{period.monthName} 2026</div>
            </div>
            <div className={styles.chartLegend}>
              <span><span className={styles.swatch} style={{ background: '#1F56F0' }} />Referrals</span>
              <span><span className={styles.swatch} style={{ background: '#10B981' }} />Onboardings</span>
            </div>
          </div>
          <div className={styles.chart} role="img" aria-label={`Weekly referrals and onboardings for ${period.monthName}`}>
            {period.weekly.map((w, i) => (
              <div key={`${period.key}-${w.label}`} className={styles.barGroup}>
                <div className={styles.bars}>
                  {[
                    [w.referrals, '#1F56F0'],
                    [w.onboardings, '#10B981'],
                  ].map(([v, color], j) => (
                    <div key={j} className={styles.barCol}>
                      <span>{v}</span>
                      <div
                        className={styles.bar}
                        style={{ height: `${(Number(v) / chartTop) * 170}px`, background: String(color), animationDelay: `${i * 60 + j * 30}ms` }}
                      />
                    </div>
                  ))}
                </div>
                <span className={styles.small}>{w.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={`${styles.card} ${styles.panel}`}>
          <div>
            <h2 className={styles.cardTitle}>Rewards this month</h2>
            <div className={styles.cardSub}>Referral rewards by status</div>
          </div>
          <div>
            {[
              ['Held', 'In the 1-day hold', period.rewards.held, styles.pillScheduled],
              ['Released', 'Available to the referrer', period.rewards.released, styles.pillLive],
              ['Used', 'Applied to a transfer', period.rewards.used, styles.pillBlue],
              ['Expired', 'Not used within 7 days', period.rewards.expired, styles.pillOff],
              ['Reversed', 'Clawed back after a reversal', period.rewards.reversed, styles.pillRejected],
            ].map(([label, desc, value, cls]) => (
              <div key={String(label)} className={styles.statusRow}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className={`${styles.pill} ${cls}`}>{label}</span>
                  <span className={styles.muted} style={{ fontSize: 13 }}>{desc}</span>
                </span>
                <b>{num(Number(value))}</b>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Top referrers (DSH-03) + Discount usage (DSH-05) */}
      <div className={styles.twoCol}>
        <section className={`${styles.card} ${styles.clip}`}>
          <div className={styles.cardHeader} style={{ borderBottom: 0, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h2 className={styles.cardTitle}>Top referrers</h2>
              <div className={styles.cardSub}>Including referrers near or at the monthly cap ({monthlyCap})</div>
            </div>
          </div>
          <div className={styles.scrollX}>
            <table className={styles.table} style={{ minWidth: 560 }}>
              <thead>
                <tr>
                  <th>Referrer</th>
                  <th>Referrals</th>
                  <th>Onboarded</th>
                  <th>Rewards</th>
                  <th>Cap status</th>
                </tr>
              </thead>
              <tbody>
                {referrers.map((r: TopReferrer & { status: CapStatus }) => (
                  <tr key={r.name} className={styles.row}>
                    <td style={{ verticalAlign: 'middle' }}>
                      <Person name={r.name} />
                    </td>
                    <td style={{ verticalAlign: 'middle' }}>{r.referrals}</td>
                    <td style={{ verticalAlign: 'middle' }}>{r.onboarded}</td>
                    <td style={{ verticalAlign: 'middle' }}>{r.rewards}</td>
                    <td style={{ verticalAlign: 'middle' }}>
                      <span className={`${styles.pill} ${CAP_CLASS[r.status]}`}>{CAP_LABEL[r.status]}</span>{' '}
                      <span className={styles.small}>
                        {r.onboarded}/{monthlyCap}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {referrers.length === 0 ? (
              <div className={styles.muted} style={{ padding: '32px 24px', textAlign: 'center', fontSize: 14 }}>
                No referrers match this status.
              </div>
            ) : null}
          </div>
        </section>

        <section className={`${styles.card} ${styles.panel}`}>
          <div>
            <h2 className={styles.cardTitle}>Discount usage</h2>
            <div className={styles.cardSub}>Transfers that used a discount this month</div>
          </div>
          {[
            ['New-customer discount', period.usage.newCustomer, '#1F56F0'],
            ['Referral rewards', period.usage.referralReward, '#7C3AED'],
          ].map(([label, u, color]) => {
            const usage = u as { transfers: number; subsidyGbp: number };
            return (
              <div key={String(label)} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className={styles.legendRow}>
                  <span className={styles.legendLabel}>{String(label)}</span>
                  <b>
                    {usage.transfers} transfers · {gbp(usage.subsidyGbp)}
                  </b>
                </div>
                <div className={styles.thinTrack}>
                  <div key={`${period.key}-${label}`} className={styles.trackFill} style={{ width: `${pct(usage.transfers, usageTotal)}%`, background: String(color) }} />
                </div>
              </div>
            );
          })}
          <div className={styles.tiles2}>
            <div className={styles.tile}>
              <div className={styles.tileLabel}>Margin floor</div>
              <div className={styles.tileValue}>{period.marginFloor.reduced + period.marginFloor.withheld}</div>
              <div className={styles.small}>
                {period.marginFloor.reduced} reduced · {period.marginFloor.withheld} withheld
              </div>
            </div>
            <div className={styles.tile}>
              <div className={styles.tileLabel}>Clawbacks</div>
              <div className={styles.tileValue}>{period.clawbacks.count}</div>
              <div className={styles.small}>{gbp(period.clawbacks.valueGbp)} reserved value released</div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
