import type { Allowance, AuditEntry, Customer, Referral, Transaction } from '../types';
import { INITIAL_REQUESTS, INITIAL_SETTINGS } from './mockData';
import { formatValue } from '../utils/format';

// STATIC DEMO DATA for Referrals, customer lookup (BO-06), suspension (BO-05) and the audit log (BO-07).
// Shapes follow the spec's data model (section 6.1). Replace with API calls later.
// Codes avoid look-alike characters (0/O, 1/I/L) as REF-01 requires.

const d = (date: string, time = '09:00') => `${date}T${time}:00Z`;

export const INITIAL_CUSTOMERS: Customer[] = [
  // Referrers (UK customers with a code)
  { id: 'c-101', name: 'Amina Hassan', country: 'UK', onboardedAt: d('2026-03-12'), code: 'AMH7K2', codeStatus: 'active' },
  { id: 'c-102', name: 'James Mwangi', country: 'UK', onboardedAt: d('2026-01-20'), code: 'JMW4PX', codeStatus: 'active' },
  { id: 'c-103', name: 'Priya Shah', country: 'UK', onboardedAt: d('2026-05-03'), code: 'PSH9RT', codeStatus: 'active' },
  { id: 'c-104', name: 'Sarah Njeri', country: 'UK', onboardedAt: d('2026-02-14'), code: 'SNJ3QD', codeStatus: 'active' },
  { id: 'c-105', name: 'Daniel Kiptoo', country: 'UK', onboardedAt: d('2026-06-30'), code: 'DKP8VM', codeStatus: 'active' },
  {
    id: 'c-106', name: 'Kevin Otieno', country: 'UK', onboardedAt: d('2025-11-02'), code: 'KVT5WN',
    codeStatus: 'suspended', codeSuspendedReason: 'Several referred accounts share one device. Under review by Compliance.',
    referrerSuspended: true, referrerSuspendedReason: 'Several referred accounts share one device. Under review by Compliance.',
  },
  // Referred customers (each also gets their own code once onboarded, R20 / REF-01)
  { id: 'c-201', name: 'Mercy Akinyi', country: 'UK', onboardedAt: d('2026-11-03'), code: 'MAK6RZ', codeStatus: 'active', referredById: 'c-101' },
  { id: 'c-202', name: 'Tom Baraka', country: 'UK', onboardedAt: d('2026-11-11'), code: 'TBR2HW', codeStatus: 'active', referredById: 'c-101' },
  { id: 'c-203', name: 'Ruth Chebet', country: 'UK', onboardedAt: d('2026-11-21'), code: 'RCH8TN', codeStatus: 'active', referredById: 'c-101' },
  { id: 'c-204', name: 'Peter Ochieng', country: 'UK', onboardedAt: d('2026-11-28'), code: 'POC3KD', codeStatus: 'active', referredById: 'c-101' },
  { id: 'c-205', name: 'Lucy Wanjiku', country: 'UK', onboardedAt: d('2026-11-15'), code: 'LWJ7MA', codeStatus: 'active', referredById: 'c-102' },
  { id: 'c-206', name: 'Samuel Mutua', country: 'UK', onboardedAt: '', referredById: 'c-102' },
  { id: 'c-207', name: 'Esther Nyambura', country: 'UK', onboardedAt: '', referredById: 'c-103' },
  { id: 'c-208', name: 'Collins Kiprono', country: 'UK', onboardedAt: d('2026-10-02'), code: 'CKP4VE', codeStatus: 'active', referredById: 'c-103' },
  { id: 'c-209', name: 'Joy Atieno', country: 'UK', onboardedAt: d('2026-11-06'), code: 'JAT9QS', codeStatus: 'active', referredById: 'c-104' },
  { id: 'c-210', name: 'Hassan Ali', country: 'UK', onboardedAt: d('2026-11-24'), code: 'HAL5XG', codeStatus: 'active', referredById: 'c-105' },
  { id: 'c-211', name: 'Naomi Moraa', country: 'UK', onboardedAt: d('2026-11-20'), code: 'NMR2PU', codeStatus: 'active', referredById: 'c-106' },
  { id: 'c-212', name: 'Victor Omondi', country: 'UK', onboardedAt: d('2026-11-20'), code: 'VOM6YB', codeStatus: 'active', referredById: 'c-106' },
];

export const INITIAL_REFERRALS: Referral[] = [
  { id: 'r-01', referrerId: 'c-101', refereeId: 'c-201', code: 'AMH7K2', status: 'completed', registeredAt: d('2026-11-02'), onboardedAt: d('2026-11-03'), windowEndsAt: d('2026-12-03'), rewardsIssued: 3 },
  { id: 'r-02', referrerId: 'c-101', refereeId: 'c-202', code: 'AMH7K2', status: 'onboarded', registeredAt: d('2026-11-10'), onboardedAt: d('2026-11-11'), windowEndsAt: d('2026-12-11'), rewardsIssued: 2 },
  { id: 'r-03', referrerId: 'c-101', refereeId: 'c-203', code: 'AMH7K2', status: 'onboarded', registeredAt: d('2026-11-20'), onboardedAt: d('2026-11-21'), windowEndsAt: d('2026-12-21'), rewardsIssued: 1 },
  { id: 'r-04', referrerId: 'c-101', refereeId: 'c-204', code: 'AMH7K2', status: 'cap-reached', registeredAt: d('2026-11-27'), onboardedAt: d('2026-11-28'), rewardsIssued: 0 },
  { id: 'r-05', referrerId: 'c-102', refereeId: 'c-205', code: 'JMW4PX', status: 'onboarded', registeredAt: d('2026-11-14'), onboardedAt: d('2026-11-15'), windowEndsAt: d('2026-12-15'), rewardsIssued: 1 },
  { id: 'r-06', referrerId: 'c-102', refereeId: 'c-206', code: 'JMW4PX', status: 'not-onboarded', registeredAt: d('2026-11-18'), rewardsIssued: 0 },
  { id: 'r-07', referrerId: 'c-103', refereeId: 'c-207', code: 'PSH9RT', status: 'registered', registeredAt: d('2026-12-02'), rewardsIssued: 0 },
  { id: 'r-08', referrerId: 'c-103', refereeId: 'c-208', code: 'PSH9RT', status: 'expired', registeredAt: d('2026-10-01'), onboardedAt: d('2026-10-02'), windowEndsAt: d('2026-11-01'), rewardsIssued: 2 },
  { id: 'r-09', referrerId: 'c-104', refereeId: 'c-209', code: 'SNJ3QD', status: 'completed', registeredAt: d('2026-11-05'), onboardedAt: d('2026-11-06'), windowEndsAt: d('2026-12-06'), rewardsIssued: 3 },
  { id: 'r-10', referrerId: 'c-105', refereeId: 'c-210', code: 'DKP8VM', status: 'onboarded', registeredAt: d('2026-11-23'), onboardedAt: d('2026-11-24'), windowEndsAt: d('2026-12-24'), rewardsIssued: 0 },
  { id: 'r-11', referrerId: 'c-106', refereeId: 'c-211', code: 'KVT5WN', status: 'suspended', registeredAt: d('2026-11-19'), onboardedAt: d('2026-11-20'), windowEndsAt: d('2026-12-20'), rewardsIssued: 1 },
  { id: 'r-12', referrerId: 'c-106', refereeId: 'c-212', code: 'KVT5WN', status: 'suspended', registeredAt: d('2026-11-19'), onboardedAt: d('2026-11-20'), windowEndsAt: d('2026-12-20'), rewardsIssued: 0 },
];

export const INITIAL_ALLOWANCES: Allowance[] = [
  // Amina – referral rewards
  { id: 'a-01', ownerId: 'c-101', source: 'REFERRAL_REWARD', referralId: 'r-01', discountPct: 0.5, status: 'used', issuedAt: d('2026-11-05'), expiresAt: d('2026-11-13'), transactionId: 't-01' },
  { id: 'a-02', ownerId: 'c-101', source: 'REFERRAL_REWARD', referralId: 'r-01', discountPct: 0.5, status: 'used', issuedAt: d('2026-11-13'), expiresAt: d('2026-11-21'), transactionId: 't-02' },
  { id: 'a-03', ownerId: 'c-101', source: 'REFERRAL_REWARD', referralId: 'r-01', discountPct: 0.5, status: 'expired', issuedAt: d('2026-11-26'), expiresAt: d('2026-12-04') },
  { id: 'a-04', ownerId: 'c-101', source: 'REFERRAL_REWARD', referralId: 'r-02', discountPct: 0.5, status: 'available', issuedAt: d('2026-11-28'), expiresAt: d('2026-12-06') },
  { id: 'a-05', ownerId: 'c-101', source: 'REFERRAL_REWARD', referralId: 'r-02', discountPct: 0.5, status: 'held', issuedAt: d('2026-12-03') },
  { id: 'a-06', ownerId: 'c-101', source: 'REFERRAL_REWARD', referralId: 'r-03', discountPct: 0.5, status: 'reversed', issuedAt: d('2026-11-23') },
  // James
  { id: 'a-07', ownerId: 'c-102', source: 'REFERRAL_REWARD', referralId: 'r-05', discountPct: 0.5, status: 'available', issuedAt: d('2026-12-01'), expiresAt: d('2026-12-09') },
  // Priya
  { id: 'a-08', ownerId: 'c-103', source: 'REFERRAL_REWARD', referralId: 'r-08', discountPct: 0.5, status: 'used', issuedAt: d('2026-10-09'), expiresAt: d('2026-10-17') },
  { id: 'a-09', ownerId: 'c-103', source: 'REFERRAL_REWARD', referralId: 'r-08', discountPct: 0.5, status: 'expired', issuedAt: d('2026-10-20'), expiresAt: d('2026-10-28') },
  // Sarah
  { id: 'a-10', ownerId: 'c-104', source: 'REFERRAL_REWARD', referralId: 'r-09', discountPct: 0.5, status: 'available', issuedAt: d('2026-11-30'), expiresAt: d('2026-12-08') },
  // Kevin – suspended, so unused rewards are frozen
  { id: 'a-11', ownerId: 'c-106', source: 'REFERRAL_REWARD', referralId: 'r-11', discountPct: 0.5, status: 'frozen', issuedAt: d('2026-11-22'), expiresAt: d('2026-11-30') },
  // New-customer allowances (3 per new customer, 90-day expiry)
  { id: 'a-20', ownerId: 'c-201', source: 'NEW_CUSTOMER', discountPct: 0.5, status: 'used', issuedAt: d('2026-11-03'), expiresAt: d('2027-02-01'), transactionId: 't-04' },
  { id: 'a-21', ownerId: 'c-201', source: 'NEW_CUSTOMER', discountPct: 0.5, status: 'used', issuedAt: d('2026-11-03'), expiresAt: d('2027-02-01'), transactionId: 't-05' },
  { id: 'a-22', ownerId: 'c-201', source: 'NEW_CUSTOMER', discountPct: 0.5, status: 'used', issuedAt: d('2026-11-03'), expiresAt: d('2027-02-01'), transactionId: 't-06' },
  { id: 'a-23', ownerId: 'c-203', source: 'NEW_CUSTOMER', discountPct: 0.5, status: 'available', issuedAt: d('2026-11-21'), expiresAt: d('2027-02-19') },
  { id: 'a-24', ownerId: 'c-203', source: 'NEW_CUSTOMER', discountPct: 0.5, status: 'available', issuedAt: d('2026-11-21'), expiresAt: d('2027-02-19') },
  { id: 'a-25', ownerId: 'c-203', source: 'NEW_CUSTOMER', discountPct: 0.5, status: 'used', issuedAt: d('2026-11-21'), expiresAt: d('2027-02-19'), transactionId: 't-07' },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: 't-01', customerId: 'c-101', at: d('2026-11-08', '10:20'), sendGbp: 400, status: 'successful', discountedGbp: 400, appliedPct: 0.5, subsidyGbp: 2 },
  { id: 't-02', customerId: 'c-101', at: d('2026-11-14', '16:05'), sendGbp: 1500, status: 'successful', discountedGbp: 1000, appliedPct: 0.35, subsidyGbp: 3.5, note: 'Reduced by margin floor' },
  { id: 't-03', customerId: 'c-101', at: d('2026-11-30', '12:40'), sendGbp: 150, status: 'successful', discountedGbp: 0, appliedPct: 0, subsidyGbp: 0, note: 'Below £200 minimum' },
  { id: 't-04', customerId: 'c-201', at: d('2026-11-04', '08:15'), sendGbp: 300, status: 'successful', discountedGbp: 300, appliedPct: 0.5, subsidyGbp: 1.5 },
  { id: 't-05', customerId: 'c-201', at: d('2026-11-12', '19:30'), sendGbp: 250, status: 'successful', discountedGbp: 250, appliedPct: 0.5, subsidyGbp: 1.25 },
  { id: 't-06', customerId: 'c-201', at: d('2026-11-25', '11:00'), sendGbp: 500, status: 'successful', discountedGbp: 500, appliedPct: 0.5, subsidyGbp: 2.5 },
  { id: 't-07', customerId: 'c-203', at: d('2026-11-22', '14:10'), sendGbp: 300, status: 'reversed', discountedGbp: 300, appliedPct: 0.5, subsidyGbp: 1.5, note: 'Charged back – linked referral reward clawed back' },
  { id: 't-08', customerId: 'c-202', at: d('2026-11-12', '09:45'), sendGbp: 220, status: 'successful', discountedGbp: 0, appliedPct: 0, subsidyGbp: 0 },
  { id: 't-09', customerId: 'c-202', at: d('2026-11-27', '17:20'), sendGbp: 600, status: 'successful', discountedGbp: 0, appliedPct: 0, subsidyGbp: 0 },
];

/** Audit log seed (BO-07): every change request in the sample data, plus the existing suspension. */
export function buildSeedAudit(): AuditEntry[] {
  const entries: AuditEntry[] = [];
  for (const r of INITIAL_REQUESTS) {
    const s = INITIAL_SETTINGS.find((x) => x.key === r.settingKey);
    if (!s) continue;
    const before = formatValue(s, r.from);
    const after = formatValue(s, r.to);
    entries.push({ id: `au-${r.id}-p`, at: r.proposedAt, actorId: r.proposedBy, action: 'proposed', entity: s.name, before, after, reason: r.reason });
    if (r.status !== 'pending' && r.reviewedBy && r.reviewedAt) {
      entries.push({
        id: `au-${r.id}-d`, at: r.reviewedAt, actorId: r.reviewedBy, action: r.status === 'approved' ? 'approved' : 'rejected',
        entity: s.name, before, after, reason: r.rejectionReason,
      });
    }
  }
  entries.push(
    { id: 'au-s1', at: d('2026-11-22', '13:05'), actorId: 'grace', action: 'suspended', entity: 'Referrer · Kevin Otieno', before: 'Active', after: 'Suspended', reason: 'Several referred accounts share one device. Under review by Compliance.' },
    { id: 'au-s2', at: d('2026-11-22', '13:06'), actorId: 'grace', action: 'suspended', entity: 'Code · KVT5WN', before: 'Active', after: 'Suspended', reason: 'Several referred accounts share one device. Under review by Compliance.' },
  );
  return entries.sort((a, b) => b.at.localeCompare(a.at));
}
