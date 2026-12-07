// Referral Programme (Phase 1) – back-office types.
// Static demo data for now; the shapes follow the spec's data model (section 6.1)
// so they can be swapped for API responses later.

export type SettingKind = 'pct' | 'gbp' | 'int';

export type SettingKey =
  | 'disc' // discount %
  | 'floor' // margin floor %
  | 'cap' // per-transfer discount cap (GBP)
  | 'min' // minimum qualifying amount (GBP)
  | 'ncc' // new-customer discounted transfers
  | 'nce' // new-customer expiry (days)
  | 'rpr' // rewards per referral
  | 'hold' // reward hold (days)
  | 'rex' // reward expiry (days)
  | 'win' // qualification window (days)
  | 'mcap' // monthly referral cap
  | 'bud'; // monthly subsidy budget (GBP)

export type SettingGroupKey = 'pricing' | 'newCustomer' | 'rewards' | 'budget';

export interface SettingGroup {
  key: SettingGroupKey;
  title: string;
  subtitle: string;
}

export interface ProgrammeSetting {
  key: SettingKey;
  group: SettingGroupKey;
  name: string;
  description: string;
  value: number;
  kind: SettingKind;
  /** Unit for whole-number settings, e.g. "days". Percent and GBP are implied by kind. */
  unit?: string;
  /** Hard maximum, where the spec defines one (discount: 1.00%). */
  max?: number;
  rangeLabel: string;
  /** True when the value is a placeholder awaiting business approval. */
  sample?: boolean;
  /** An approved change that takes effect later. */
  scheduled?: { value: number; from: string };
}

export type Effective = 'immediate' | 'next-month';
export type ChangeStatus = 'pending' | 'approved' | 'rejected';

export interface ChangeRequest {
  id: string;
  settingKey: SettingKey;
  from: number;
  to: number;
  proposedBy: string; // DemoUser id
  proposedAt: string; // ISO
  effective: Effective;
  effectiveFrom?: string; // ISO, when effective is 'next-month'
  reason: string;
  status: ChangeStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface DemoUser {
  id: string;
  name: string;
  role: string;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info';
}

// ---------- Referrals, customer lookup and audit (spec 4.9, 5.1, 5.2, 6.1) ----------

export type ReferralStatus =
  | 'registered'
  | 'not-onboarded'
  | 'onboarded'
  | 'completed'
  | 'expired'
  | 'cap-reached'
  | 'suspended';

export type AllowanceStatus = 'held' | 'available' | 'reserved' | 'used' | 'expired' | 'frozen' | 'reversed';
export type AllowanceSource = 'NEW_CUSTOMER' | 'REFERRAL_REWARD';

export interface Customer {
  id: string;
  name: string;
  country: 'UK';
  onboardedAt: string; // ISO
  /** Referral code (only UK customers who can refer). */
  code?: string;
  codeStatus?: 'active' | 'suspended';
  codeSuspendedReason?: string;
  referrerSuspended?: boolean;
  referrerSuspendedReason?: string;
  /** Locked at registration (ATT-03): never editable. */
  referredById?: string;
}

export interface Referral {
  id: string;
  referrerId: string;
  refereeId: string;
  code: string;
  status: ReferralStatus;
  registeredAt: string;
  onboardedAt?: string;
  windowEndsAt?: string;
  rewardsIssued: number; // 0 to 3
}

export interface Allowance {
  id: string;
  ownerId: string;
  source: AllowanceSource;
  referralId?: string;
  discountPct: number;
  status: AllowanceStatus;
  issuedAt: string;
  expiresAt?: string;
  transactionId?: string;
}

export interface Transaction {
  id: string;
  customerId: string;
  at: string;
  sendGbp: number;
  status: 'successful' | 'failed' | 'reversed';
  /** Part of the send amount the discount applied to (max = per-transfer cap). 0 = no discount. */
  discountedGbp: number;
  appliedPct: number;
  subsidyGbp: number;
  note?: string;
}

export type AuditAction = 'proposed' | 'approved' | 'rejected' | 'suspended' | 'reinstated' | 'programme-on' | 'programme-off';

export interface AuditEntry {
  id: string;
  at: string;
  actorId: string;
  action: AuditAction;
  entity: string;
  before?: string;
  after?: string;
  reason?: string;
}
