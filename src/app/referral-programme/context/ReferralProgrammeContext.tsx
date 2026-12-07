'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEMO_USERS, INITIAL_REQUESTS, INITIAL_SETTINGS } from '../data/mockData';
import {
  INITIAL_ALLOWANCES,
  INITIAL_CUSTOMERS,
  INITIAL_REFERRALS,
  INITIAL_TRANSACTIONS,
  buildSeedAudit,
} from '../data/referralData';
import type {
  Allowance,
  AuditAction,
  AuditEntry,
  ChangeRequest,
  Customer,
  DemoUser,
  Effective,
  ProgrammeSetting,
  Referral,
  SettingKey,
  ToastMessage,
  Transaction,
} from '../types';
import { formatDate, formatValue, startOfNextMonth } from '../utils/format';

// Holds all demo state for the module so every page stays in sync (a change proposed on
// Settings shows on Approvals, Audit log and Overview). It lives in the module layout, so it
// survives page switches but resets on a full reload (no backend yet).

export type SuspendTarget = 'referrer' | 'code';

interface ReferralProgrammeState {
  settings: ProgrammeSetting[];
  requests: ChangeRequest[];
  programmeOn: boolean;
  users: DemoUser[];
  currentUser: DemoUser;
  pendingCount: number;
  toast: ToastMessage | null;
  customers: Customer[];
  referrals: Referral[];
  allowances: Allowance[];
  transactions: Transaction[];
  audit: AuditEntry[];
  getSetting: (key: SettingKey) => ProgrammeSetting;
  getUserName: (id: string) => string;
  getCustomer: (id: string) => Customer | undefined;
  pendingFor: (key: SettingKey) => ChangeRequest | undefined;
  proposeChange: (input: { key: SettingKey; to: number; effective: Effective; reason: string }) => void;
  approve: (id: string) => void;
  reject: (id: string, reason: string) => void;
  setProgrammeOn: (on: boolean) => void;
  suspend: (customerId: string, target: SuspendTarget, reason: string) => void;
  reinstate: (customerId: string, target: SuspendTarget, reason: string) => void;
  setCurrentUserId: (id: string) => void;
  dismissToast: () => void;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
}

const ReferralProgrammeContext = createContext<ReferralProgrammeState | null>(null);

let auditSeq = 0;
const nowIso = () => new Date().toISOString();

export function ReferralProgrammeProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<ProgrammeSetting[]>(INITIAL_SETTINGS);
  const [requests, setRequests] = useState<ChangeRequest[]>(INITIAL_REQUESTS);
  const [programmeOn, setProgrammeOnState] = useState(true);
  const [currentUserId, setCurrentUserId] = useState(DEMO_USERS[0].id);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [referrals, setReferrals] = useState<Referral[]>(INITIAL_REFERRALS);
  const [allowances, setAllowances] = useState<Allowance[]>(INITIAL_ALLOWANCES);
  const [transactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [audit, setAudit] = useState<AuditEntry[]>(buildSeedAudit);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [toast]);

  const log = useCallback(
    (entry: { action: AuditAction; entity: string; before?: string; after?: string; reason?: string }) => {
      auditSeq += 1;
      setAudit((prev) => [{ id: `au-live-${Date.now()}-${auditSeq}`, at: nowIso(), actorId: currentUserId, ...entry }, ...prev]);
    },
    [currentUserId],
  );

  const currentUser = DEMO_USERS.find((u) => u.id === currentUserId) ?? DEMO_USERS[0];

  const getSetting = useCallback(
    (key: SettingKey) => settings.find((s) => s.key === key) as ProgrammeSetting,
    [settings],
  );
  const getUserName = useCallback((id: string) => DEMO_USERS.find((u) => u.id === id)?.name ?? id, []);
  const getCustomer = useCallback((id: string) => customers.find((c) => c.id === id), [customers]);
  const pendingFor = useCallback(
    (key: SettingKey) => requests.find((r) => r.settingKey === key && r.status === 'pending'),
    [requests],
  );

  const proposeChange: ReferralProgrammeState['proposeChange'] = useCallback(
    ({ key, to, effective, reason }) => {
      const setting = settings.find((s) => s.key === key);
      if (!setting || requests.some((r) => r.settingKey === key && r.status === 'pending')) return;
      const request: ChangeRequest = {
        id: `cr-${Date.now()}`,
        settingKey: key,
        from: setting.value,
        to,
        proposedBy: currentUserId,
        proposedAt: nowIso(),
        effective,
        effectiveFrom: effective === 'next-month' ? startOfNextMonth() : undefined,
        reason,
        status: 'pending',
      };
      setRequests((prev) => [request, ...prev]);
      log({ action: 'proposed', entity: setting.name, before: formatValue(setting, setting.value), after: formatValue(setting, to), reason });
      showToast(`${setting.name} change saved as Pending approval. A second user must approve it.`);
    },
    [settings, requests, currentUserId, log, showToast],
  );

  const approve = useCallback(
    (id: string) => {
      const req = requests.find((r) => r.id === id);
      // Maker-checker (BO-03): the proposer can never approve their own change.
      if (!req || req.status !== 'pending' || req.proposedBy === currentUserId) return;
      const setting = settings.find((s) => s.key === req.settingKey);
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'approved', reviewedBy: currentUserId, reviewedAt: nowIso() } : r)),
      );
      setSettings((prev) =>
        prev.map((s) => {
          if (s.key !== req.settingKey) return s;
          if (req.effective === 'next-month' && req.effectiveFrom) {
            return { ...s, scheduled: { value: req.to, from: req.effectiveFrom } };
          }
          return { ...s, value: req.to, scheduled: undefined };
        }),
      );
      if (setting) {
        log({ action: 'approved', entity: setting.name, before: formatValue(setting, req.from), after: formatValue(setting, req.to) });
        const when = req.effective === 'next-month' && req.effectiveFrom ? `from ${formatDate(req.effectiveFrom)}` : 'now';
        showToast(`${setting.name} change approved. ${formatValue(setting, req.to)} is live ${when}.`);
      }
    },
    [requests, settings, currentUserId, log, showToast],
  );

  const reject = useCallback(
    (id: string, reason: string) => {
      const req = requests.find((r) => r.id === id);
      if (!req || req.status !== 'pending' || req.proposedBy === currentUserId) return;
      const setting = settings.find((s) => s.key === req.settingKey);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: 'rejected', reviewedBy: currentUserId, reviewedAt: nowIso(), rejectionReason: reason } : r,
        ),
      );
      if (setting) log({ action: 'rejected', entity: setting.name, before: formatValue(setting, req.from), after: formatValue(setting, req.to), reason });
      showToast(`${setting?.name ?? 'Setting'} change rejected. The reason is kept with the change.`, 'info');
    },
    [requests, settings, currentUserId, log, showToast],
  );

  const setProgrammeOn = useCallback(
    (on: boolean) => {
      setProgrammeOnState(on);
      log({ action: on ? 'programme-on' : 'programme-off', entity: 'Programme', before: on ? 'Off' : 'Live', after: on ? 'Live' : 'Off' });
      showToast(on ? 'Referral programme turned on.' : 'Referral programme turned off.', on ? 'success' : 'info');
    },
    [log, showToast],
  );

  // BO-05: suspend or reinstate a referrer or a code, with a mandatory reason.
  // A suspended referrer's unused (Available) rewards are frozen; reinstating releases them.
  const suspend = useCallback(
    (customerId: string, target: SuspendTarget, reason: string) => {
      const c = customers.find((x) => x.id === customerId);
      if (!c || !reason.trim()) return;
      if (target === 'referrer') {
        setCustomers((prev) => prev.map((x) => (x.id === customerId ? { ...x, referrerSuspended: true, referrerSuspendedReason: reason } : x)));
        setAllowances((prev) => prev.map((a) => (a.ownerId === customerId && a.status === 'available' ? { ...a, status: 'frozen' } : a)));
        setReferrals((prev) => prev.map((r) => (r.referrerId === customerId && r.status === 'onboarded' ? { ...r, status: 'suspended' } : r)));
        log({ action: 'suspended', entity: `Referrer · ${c.name}`, before: 'Active', after: 'Suspended', reason });
        showToast(`${c.name} suspended as a referrer. Unused rewards are frozen.`, 'info');
      } else {
        setCustomers((prev) => prev.map((x) => (x.id === customerId ? { ...x, codeStatus: 'suspended', codeSuspendedReason: reason } : x)));
        log({ action: 'suspended', entity: `Code · ${c.code}`, before: 'Active', after: 'Suspended', reason });
        showToast(`Code ${c.code} suspended. It can't be used at registration.`, 'info');
      }
    },
    [customers, log, showToast],
  );

  const reinstate = useCallback(
    (customerId: string, target: SuspendTarget, reason: string) => {
      const c = customers.find((x) => x.id === customerId);
      if (!c || !reason.trim()) return;
      if (target === 'referrer') {
        const now = nowIso();
        setCustomers((prev) => prev.map((x) => (x.id === customerId ? { ...x, referrerSuspended: false, referrerSuspendedReason: undefined } : x)));
        // Frozen → Available, or Expired if the expiry passed while frozen (status model 5.2).
        setAllowances((prev) =>
          prev.map((a) =>
            a.ownerId === customerId && a.status === 'frozen'
              ? { ...a, status: a.expiresAt && a.expiresAt < now ? 'expired' : 'available' }
              : a,
          ),
        );
        setReferrals((prev) => prev.map((r) => (r.referrerId === customerId && r.status === 'suspended' ? { ...r, status: 'onboarded' } : r)));
        log({ action: 'reinstated', entity: `Referrer · ${c.name}`, before: 'Suspended', after: 'Active', reason });
        showToast(`${c.name} reinstated as a referrer.`);
      } else {
        setCustomers((prev) => prev.map((x) => (x.id === customerId ? { ...x, codeStatus: 'active', codeSuspendedReason: undefined } : x)));
        log({ action: 'reinstated', entity: `Code · ${c.code}`, before: 'Suspended', after: 'Active', reason });
        showToast(`Code ${c.code} reinstated.`);
      }
    },
    [customers, log, showToast],
  );

  const value = useMemo<ReferralProgrammeState>(
    () => ({
      settings,
      requests,
      programmeOn,
      users: DEMO_USERS,
      currentUser,
      pendingCount: requests.filter((r) => r.status === 'pending').length,
      toast,
      customers,
      referrals,
      allowances,
      transactions,
      audit,
      getSetting,
      getUserName,
      getCustomer,
      pendingFor,
      proposeChange,
      approve,
      reject,
      setProgrammeOn,
      suspend,
      reinstate,
      setCurrentUserId,
      dismissToast: () => setToast(null),
      notify: showToast,
    }),
    [settings, requests, programmeOn, currentUser, toast, customers, referrals, allowances, transactions, audit, getSetting, getUserName, getCustomer, pendingFor, proposeChange, approve, reject, setProgrammeOn, suspend, reinstate, showToast],
  );

  return <ReferralProgrammeContext.Provider value={value}>{children}</ReferralProgrammeContext.Provider>;
}

export function useReferralProgramme(): ReferralProgrammeState {
  const ctx = useContext(ReferralProgrammeContext);
  if (!ctx) throw new Error('useReferralProgramme must be used inside <ReferralProgrammeProvider>');
  return ctx;
}
