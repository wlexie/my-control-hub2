import { redirect } from 'next/navigation';

// /referral-programme → Overview
export default function ReferralProgrammePage() {
  redirect('/referral-programme/overview');
}
