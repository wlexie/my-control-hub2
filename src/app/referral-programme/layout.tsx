import type { ReactNode } from 'react';
import { ReferralProgrammeProvider } from './context/ReferralProgrammeContext';
import ReferralShell from './components/ReferralShell';

// Referral Programme module: its own sidebar, header and demo state,
// alongside ControlHub's other modules (Back Office, Omnisupport).
export default function ReferralProgrammeLayout({ children }: { children: ReactNode }) {
  return (
    <ReferralProgrammeProvider>
      <ReferralShell>{children}</ReferralShell>
    </ReferralProgrammeProvider>
  );
}
