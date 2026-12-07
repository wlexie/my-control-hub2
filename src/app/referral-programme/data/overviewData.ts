// STATIC DEMO DATA for the Overview dashboard (spec section 4.10, DSH-01 to DSH-06).
// Replace with the referral service's reporting API once it exists.
// Numbers are internally consistent: weekly totals add up to the KPI totals, and
// discount usage subsidy adds up to the budget panel's actual spend.

export type PeriodKey = '2026-11' | '2026-10';

export interface TopReferrer {
  name: string;
  referrals: number;
  onboarded: number; // referrals that reached Onboarded this month (counts toward the cap, R13a)
  rewards: number;
}

export interface OverviewPeriod {
  key: PeriodKey;
  label: string; // "1 Nov – 30 Nov 2026"
  monthName: string; // "November"
  previousKey?: PeriodKey;
  /** Deltas to show when there is no previous period in the data. */
  fallbackDeltas: { visits: number; registered: number; onboarded: number; released: number };
  funnel: { visits: number; registered: number; onboarded: number; firstQualifying: number; threeQualifying: number };
  medianDaysToFirstTransfer: number;
  weekly: Array<{ label: string; referrals: number; onboardings: number }>;
  rewards: { held: number; released: number; used: number; expired: number; reversed: number };
  budget: { actualGbp: number; reservedGbp: number };
  usage: {
    newCustomer: { transfers: number; subsidyGbp: number };
    referralReward: { transfers: number; subsidyGbp: number };
  };
  marginFloor: { reduced: number; withheld: number };
  clawbacks: { count: number; valueGbp: number };
  topReferrers: TopReferrer[];
}

export const OVERVIEW_PERIODS: OverviewPeriod[] = [
  {
    key: '2026-11',
    label: '1 Nov – 30 Nov 2026',
    monthName: 'November',
    previousKey: '2026-10',
    fallbackDeltas: { visits: 0, registered: 0, onboarded: 0, released: 0 },
    funnel: { visits: 2480, registered: 312, onboarded: 186, firstQualifying: 121, threeQualifying: 48 },
    medianDaysToFirstTransfer: 4.6,
    weekly: [
      { label: '3–9 Nov', referrals: 64, onboardings: 38 },
      { label: '10–16 Nov', referrals: 81, onboardings: 47 },
      { label: '17–23 Nov', referrals: 92, onboardings: 55 },
      { label: '24–30 Nov', referrals: 75, onboardings: 46 },
    ],
    rewards: { held: 12, released: 214, used: 151, expired: 39, reversed: 6 },
    budget: { actualGbp: 1380, reservedGbp: 1860 },
    usage: {
      newCustomer: { transfers: 196, subsidyGbp: 905 },
      referralReward: { transfers: 151, subsidyGbp: 475 },
    },
    marginFloor: { reduced: 23, withheld: 4 },
    clawbacks: { count: 6, valueGbp: 30 },
    topReferrers: [
      { name: 'Amina Hassan', referrals: 14, onboarded: 10, rewards: 24 },
      { name: 'James Mwangi', referrals: 11, onboarded: 9, rewards: 21 },
      { name: 'Priya Shah', referrals: 9, onboarded: 8, rewards: 19 },
      { name: 'Sarah Njeri', referrals: 6, onboarded: 6, rewards: 16 },
      { name: 'Daniel Kiptoo', referrals: 7, onboarded: 5, rewards: 12 },
    ],
  },
  {
    key: '2026-10',
    label: '1 Oct – 31 Oct 2026',
    monthName: 'October',
    fallbackDeltas: { visits: 6, registered: 4, onboarded: 7, released: 11 },
    funnel: { visits: 2100, registered: 279, onboarded: 171, firstQualifying: 110, threeQualifying: 41 },
    medianDaysToFirstTransfer: 5.1,
    weekly: [
      { label: '1–7 Oct', referrals: 58, onboardings: 35 },
      { label: '8–14 Oct', referrals: 70, onboardings: 44 },
      { label: '15–21 Oct', referrals: 77, onboardings: 47 },
      { label: '22–31 Oct', referrals: 74, onboardings: 45 },
    ],
    rewards: { held: 0, released: 223, used: 160, expired: 55, reversed: 8 },
    budget: { actualGbp: 1450, reservedGbp: 1210 },
    usage: {
      newCustomer: { transfers: 205, subsidyGbp: 950 },
      referralReward: { transfers: 160, subsidyGbp: 500 },
    },
    marginFloor: { reduced: 18, withheld: 2 },
    clawbacks: { count: 8, valueGbp: 40 },
    topReferrers: [
      { name: 'James Mwangi', referrals: 12, onboarded: 10, rewards: 26 },
      { name: 'Amina Hassan', referrals: 10, onboarded: 8, rewards: 20 },
      { name: 'Kevin Otieno', referrals: 8, onboarded: 7, rewards: 17 },
      { name: 'Priya Shah', referrals: 6, onboarded: 5, rewards: 13 },
      { name: 'Faith Achieng', referrals: 5, onboarded: 4, rewards: 9 },
    ],
  },
];
