'use client';

import { useEffect, useId, useRef, useState } from 'react';
import styles from '../referral.module.css';
import { useReferralProgramme } from '../context/ReferralProgrammeContext';
import type { Effective, SettingKey } from '../types';
import { formatDate, formatValue, inputHint, startOfNextMonth, unitLabel, unitSuffix, validateDraft } from '../utils/format';
import { buildPreview, previewNote } from '../utils/preview';
import { CloseIcon, EyeIcon } from './Icons';

interface ProposeChangeDrawerProps {
  settingKey: SettingKey;
  onClose: () => void;
}

const CLOSE_MS = 200;

export default function ProposeChangeDrawer({ settingKey, onClose }: ProposeChangeDrawerProps) {
  const { settings, getSetting, pendingFor, proposeChange, getUserName, currentUser } = useReferralProgramme();
  const setting = getSetting(settingKey);
  const pending = pendingFor(settingKey);

  const [draft, setDraft] = useState('');
  const [reason, setReason] = useState('');
  const [effective, setEffective] = useState<Effective>('immediate');
  const [closing, setClosing] = useState(false);

  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Animate out, then unmount.
  const close = () => {
    if (closing) return;
    setClosing(true);
    closeTimer.current = setTimeout(onClose, CLOSE_MS);
  };
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  const { value, error } = validateDraft(setting, draft);
  const canSubmit = !pending && value !== undefined && !error && reason.trim().length > 0;

  const nowRows = buildPreview(settingKey, setting.value, settings);
  const nextRows = value !== undefined ? buildPreview(settingKey, value, settings) : null;
  const note = previewNote(settingKey);

  const submit = () => {
    if (!canSubmit || value === undefined) return;
    proposeChange({ key: settingKey, to: value, effective, reason: reason.trim() });
    close();
  };

  return (
    <div
      className={`${styles.overlay} ${styles.overlayEnd} ${closing ? styles.overlayClosing : ''}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`${styles.drawer} ${closing ? styles.drawerClosing : ''}`}
      >
        <div className={styles.drawerHead}>
          <h2 id={titleId} className={styles.drawerTitle}>
            Propose change
          </h2>
          <button type="button" aria-label="Close" className={styles.iconBtn} onClick={close}>
            <CloseIcon size={20} />
          </button>
        </div>

        <div className={styles.summary}>
          <div className={styles.settingName} style={{ fontSize: 15, fontWeight: 600 }}>
            {setting.name}
          </div>
          <div className={styles.desc}>{setting.description}</div>
          <div className={styles.summaryGrid}>
            <div>
              <div className={styles.muted}>Live value</div>
              <div className={styles.summaryValue}>{formatValue(setting, setting.value)}</div>
            </div>
            <div>
              <div className={styles.muted}>Allowed range</div>
              <div style={{ fontWeight: 500, marginTop: 4 }}>{setting.rangeLabel}</div>
            </div>
          </div>
        </div>

        {pending ? (
          <div className={styles.warn}>
            A change to this setting ({formatValue(setting, pending.from)} → {formatValue(setting, pending.to)}, by{' '}
            {pending.proposedBy === currentUser.id ? 'you' : getUserName(pending.proposedBy)}) is already pending
            approval. It must be approved or rejected before a new one can be proposed.
          </div>
        ) : (
          <>
            <div className={styles.field}>
              <label htmlFor={`${titleId}-value`} className={styles.label}>
                New value ({unitLabel(setting)})
              </label>
              <div className={`${styles.inputWrap} ${error ? styles.inputError : ''}`}>
                {setting.kind === 'gbp' ? <span className={styles.prefix}>£</span> : null}
                <input
                  id={`${titleId}-value`}
                  ref={inputRef}
                  inputMode="decimal"
                  autoComplete="off"
                  className={styles.input}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={`${titleId}-hint`}
                />
                <span className={styles.affix}>{unitSuffix(setting)}</span>
              </div>
              {error ? (
                <div role="alert" className={styles.error}>
                  {error}
                </div>
              ) : null}
              <div id={`${titleId}-hint`} className={styles.hint}>
                {inputHint(setting)}
              </div>
            </div>

            {nowRows.length > 0 ? (
              <div className={styles.preview}>
                <div className={styles.previewHead}>
                  <div className={styles.previewTitle}>
                    <EyeIcon size={16} stroke="#1F56F0" />
                    What this changes
                  </div>
                  <div className={styles.previewCols}>
                    <span>Live</span>
                    <span style={{ color: '#1F56F0', fontWeight: 600 }}>New</span>
                  </div>
                </div>
                {nowRows.map((row, i) => {
                  const next = nextRows ? nextRows[i].value : '—';
                  const cls = !nextRows ? styles.previewEmpty : next === row.value ? styles.previewSame : styles.previewNew;
                  return (
                    <div key={row.label} className={styles.previewRow}>
                      <div className={styles.previewLabel}>{row.label}</div>
                      <div className={styles.previewValues}>
                        <span className={styles.muted}>{row.value}</span>
                        <span key={next} className={cls}>
                          {next}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {note ? <div className={styles.previewNote}>{note}</div> : null}
              </div>
            ) : null}

            <div className={styles.field}>
              <label htmlFor={`${titleId}-eff`} className={styles.label}>
                Takes effect
              </label>
              <select
                id={`${titleId}-eff`}
                className={styles.select}
                value={effective}
                onChange={(e) => setEffective(e.target.value as Effective)}
              >
                <option value="immediate">Immediately on approval</option>
                <option value="next-month">Start of next month ({formatDate(startOfNextMonth())})</option>
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${titleId}-reason`} className={styles.label}>
                Reason for change (required)
              </label>
              <textarea
                id={`${titleId}-reason`}
                rows={3}
                className={styles.textarea}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Treasury approved a lower floor for December"
              />
            </div>
          </>
        )}

        <div className={styles.footer}>
          <button type="button" className={styles.btn} onClick={close}>
            Cancel
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            disabled={!canSubmit}
            onClick={submit}
          >
            Submit for approval
          </button>
        </div>
      </div>
    </div>
  );
}
