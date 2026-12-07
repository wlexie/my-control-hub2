import type { ChangeRequest, DemoUser, ProgrammeSetting, SettingGroup } from '../types';

// STATIC DEMO DATA – replace with API calls once the referral service is built.
// Values marked `sample: true` are placeholders: the monthly referral cap (approval A6)
// and the monthly budget (approval A1) have not been decided yet.

const RANGE_TBC = 'Range TBC';

export const DEMO_USERS: DemoUser[] = [
  { id: 'lexie', name: 'Lexie Wambui', role: 'Operations' },
  { id: 'brian', name: 'Brian Otieno', role: 'Finance' },
  { id: 'grace', name: 'Grace Wanjiru', role: 'Treasury' },
];

export const SETTING_GROUPS: SettingGroup[] = [
  { key: 'pricing', title: 'Discount and pricing', subtitle: 'How the discounted GBP → KES rate is worked out at quote time' },
  { key: 'newCustomer', title: 'New-customer discount', subtitle: 'For every customer onboarded after go-live, referred or not' },
  { key: 'rewards', title: 'Referral rewards', subtitle: 'What referrers earn when the people they refer transact' },
  { key: 'budget', title: 'Subsidy budget', subtitle: 'Caps the total cost of discounts each calendar month' },
];

export const INITIAL_SETTINGS: ProgrammeSetting[] = [
  { key: 'disc', group: 'pricing', name: 'Discount', description: 'Up to this much better than the live standard rate', value: 0.5, kind: 'pct', max: 1, rangeLabel: '0.00% – 1.00% (hard cap)' },
  { key: 'floor', group: 'pricing', name: 'Margin floor', description: 'Standard margin must exceed the applied discount by at least this much', value: 0.65, kind: 'pct', rangeLabel: RANGE_TBC },
  { key: 'cap', group: 'pricing', name: 'Per-transfer discount cap', description: 'Discount applies only to this first part of a transfer', value: 1000, kind: 'gbp', rangeLabel: RANGE_TBC },
  { key: 'min', group: 'pricing', name: 'Minimum qualifying amount', description: 'Transfers below this get no discount and don’t count toward rewards', value: 200, kind: 'gbp', rangeLabel: RANGE_TBC },
  { key: 'ncc', group: 'newCustomer', name: 'Discounted transfers', description: 'Number of discounted qualifying transfers each new customer gets', value: 3, kind: 'int', unit: 'transfers', rangeLabel: RANGE_TBC },
  { key: 'nce', group: 'newCustomer', name: 'Expiry', description: 'Days after onboarding before unused new-customer transfers expire', value: 90, kind: 'int', unit: 'days', rangeLabel: RANGE_TBC },
  { key: 'rpr', group: 'rewards', name: 'Rewards per referral', description: 'One reward for each of the referred customer’s first qualifying transfers, up to this number', value: 3, kind: 'int', unit: 'rewards', rangeLabel: RANGE_TBC },
  { key: 'hold', group: 'rewards', name: 'Reward hold', description: 'Days a reward is held after the referred transfer succeeds', value: 1, kind: 'int', unit: 'days', rangeLabel: RANGE_TBC },
  { key: 'rex', group: 'rewards', name: 'Reward expiry', description: 'Days after release before an unused reward expires', value: 7, kind: 'int', unit: 'days', rangeLabel: RANGE_TBC },
  { key: 'win', group: 'rewards', name: 'Qualification window', description: 'Days from onboarding in which the referred customer’s transfers can earn rewards', value: 30, kind: 'int', unit: 'days', rangeLabel: RANGE_TBC },
  { key: 'mcap', group: 'rewards', name: 'Monthly referral cap', description: 'Referrals per referrer per calendar month that can earn rewards', value: 10, kind: 'int', unit: 'referrals', rangeLabel: RANGE_TBC, sample: true },
  { key: 'bud', group: 'budget', name: 'Monthly subsidy budget', description: 'Alerts at 75% and 90%. New issuance stops automatically at 100%', value: 5000, kind: 'gbp', rangeLabel: RANGE_TBC, sample: true },
];

export const INITIAL_REQUESTS: ChangeRequest[] = [
  {
    id: 'cr-1005', settingKey: 'floor', from: 0.65, to: 0.7, proposedBy: 'brian',
    proposedAt: '2026-11-26T11:12:00Z', effective: 'immediate',
    reason: 'Treasury asked for a wider margin buffer in December.', status: 'pending',
  },
  {
    id: 'cr-1006', settingKey: 'bud', from: 5000, to: 6000, proposedBy: 'lexie',
    proposedAt: '2026-11-27T06:05:00Z', effective: 'next-month', effectiveFrom: '2026-11-30T21:00:00Z',
    reason: 'Higher December volume expected around the holidays.', status: 'pending',
  },
  {
    id: 'cr-1004', settingKey: 'rex', from: 7, to: 14, proposedBy: 'brian',
    proposedAt: '2026-11-19T08:30:00Z', effective: 'immediate', reason: 'Give referrers more time to use rewards.',
    status: 'rejected', reviewedBy: 'grace', reviewedAt: '2026-11-20T08:40:00Z',
    rejectionReason: 'Keep at 7 days as agreed in spec v1.2 until pilot results are in.',
  },
  {
    id: 'cr-1003', settingKey: 'min', from: 150, to: 200, proposedBy: 'grace',
    proposedAt: '2026-11-17T09:00:00Z', effective: 'immediate', reason: 'Align with the £200 minimum in spec v1.2.',
    status: 'approved', reviewedBy: 'brian', reviewedAt: '2026-11-18T13:02:00Z',
  },
  {
    id: 'cr-1002', settingKey: 'floor', from: 0.6, to: 0.65, proposedBy: 'brian',
    proposedAt: '2026-11-13T12:00:00Z', effective: 'immediate', reason: 'Treasury margin-floor policy (approval A2).',
    status: 'approved', reviewedBy: 'lexie', reviewedAt: '2026-11-14T07:21:00Z',
  },
];
