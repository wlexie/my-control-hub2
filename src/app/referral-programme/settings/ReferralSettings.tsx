'use client';

import { useState } from 'react';
import styles from '../referral.module.css';
import { useReferralProgramme } from '../context/ReferralProgrammeContext';
import { SETTING_GROUPS } from '../data/mockData';
import type { SettingKey } from '../types';
import { formatDate, formatValue } from '../utils/format';
import ConfirmDialog from '../components/ConfirmDialog';
import ProposeChangeDrawer from '../components/ProposeChangeDrawer';
import { InfoIcon, PowerIcon } from '../components/Icons';

export default function ReferralSettings() {
  const { settings, programmeOn, setProgrammeOn, pendingFor, currentUser, getUserName } = useReferralProgramme();
  const [editing, setEditing] = useState<SettingKey | null>(null);
  const [confirmToggle, setConfirmToggle] = useState(false);

  return (
    <>
      {/* Programme on/off (BO-01) */}
      <section className={`${styles.card} ${styles.statusCard}`}>
        <div className={styles.statusLeft}>
          <div
            className={styles.iconTile}
            style={{ background: programmeOn ? '#DCFCE7' : '#F3F4F6', color: programmeOn ? '#166534' : '#374151' }}
          >
            <PowerIcon size={22} />
          </div>
          <div>
            <div className={styles.statusTitle}>Programme status</div>
            <div className={styles.statusText}>
              {programmeOn
                ? 'Referral codes are being accepted at registration.'
                : 'Referral codes are not being accepted at registration.'}
            </div>
          </div>
        </div>
        <div className={styles.statusRight}>
          <span className={`${styles.pill} ${programmeOn ? styles.pillLive : styles.pillOff}`} style={{ fontSize: 13, padding: '5px 12px' }}>
            <span aria-hidden="true" className={`${styles.dot} ${programmeOn ? styles.dotLive : ''}`} />
            {programmeOn ? 'Live' : 'Off'}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={programmeOn}
            aria-label="Referral programme on"
            className={`${styles.switch} ${programmeOn ? styles.switchOn : ''}`}
            onClick={() => setConfirmToggle(true)}
          >
            <span aria-hidden="true" className={styles.knob} />
          </button>
        </div>
      </section>

      <div className={styles.banner}>
        <InfoIcon size={18} style={{ flex: 'none', marginTop: 1 }} />
        <div>
          Changes to these settings are saved as <b>Pending approval</b> and only apply once a second authorised user
          approves them. You can&apos;t approve your own change.
        </div>
      </div>

      {SETTING_GROUPS.map((group, gi) => (
        <section key={group.key} className={`${styles.card} ${styles.clip}`} style={{ animationDelay: `${gi * 60}ms` }}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>{group.title}</h2>
            <div className={styles.cardSub}>{group.subtitle}</div>
          </div>
          <div className={styles.scrollX}>
            <table className={styles.table} style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th style={{ width: '40%' }}>Setting</th>
                  <th>Live value</th>
                  <th>Allowed range</th>
                  <th>Status</th>
                  <th className={styles.right}>
                    <span className={styles.srOnly}>Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {settings
                  .filter((s) => s.group === group.key)
                  .map((s) => {
                    const pending = pendingFor(s.key);
                    return (
                      <tr key={s.key} className={styles.row}>
                        <td>
                          <div className={styles.settingName}>{s.name}</div>
                          <div className={styles.desc}>{s.description}</div>
                        </td>
                        <td className={styles.value}>
                          {formatValue(s, s.value)}
                          {s.sample ? <span className={styles.sampleTag}>Sample value</span> : null}
                        </td>
                        <td className={`${styles.nowrap} ${styles.muted}`} style={{ fontSize: 13 }}>
                          {s.rangeLabel}
                        </td>
                        <td>
                          {pending ? (
                            <>
                              <span className={`${styles.pill} ${styles.pillPending}`}>Pending</span>
                              <div className={`${styles.small} ${styles.nowrap}`} style={{ marginTop: 4 }}>
                                → {formatValue(s, pending.to)} ·{' '}
                                {pending.proposedBy === currentUser.id ? 'You' : getUserName(pending.proposedBy)}
                              </div>
                            </>
                          ) : s.scheduled ? (
                            <>
                              <span className={`${styles.pill} ${styles.pillScheduled}`}>Scheduled</span>
                              <div className={`${styles.small} ${styles.nowrap}`} style={{ marginTop: 4 }}>
                                → {formatValue(s, s.scheduled.value)} from {formatDate(s.scheduled.from)}
                              </div>
                            </>
                          ) : (
                            <span className={`${styles.pill} ${styles.pillLive}`}>Live</span>
                          )}
                        </td>
                        <td className={styles.right}>
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.btnSm} ${styles.btnLink}`}
                            onClick={() => setEditing(s.key)}
                          >
                            Propose change
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {editing ? <ProposeChangeDrawer key={editing} settingKey={editing} onClose={() => setEditing(null)} /> : null}

      {confirmToggle ? (
        <ConfirmDialog
          title={programmeOn ? 'Turn off the referral programme?' : 'Turn on the referral programme?'}
          confirmLabel={programmeOn ? 'Turn off programme' : 'Turn on programme'}
          tone={programmeOn ? 'danger' : 'primary'}
          onCancel={() => setConfirmToggle(false)}
          onConfirm={() => {
            setProgrammeOn(!programmeOn);
            setConfirmToggle(false);
          }}
        >
          <div className={styles.dialogBody}>
            {programmeOn
              ? 'New customers will no longer be able to register with a referral code.'
              : 'New customers will be able to register with a referral code again.'}
          </div>
        </ConfirmDialog>
      ) : null}
    </>
  );
}
