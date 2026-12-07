"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import styles from "../referral.module.css";
import { useReferralProgramme } from "../context/ReferralProgrammeContext";
import { initials } from "../utils/format";
import Toast from "./Toast";
import {
  ArrowLeftIcon,
  CheckSquareIcon,
  GiftIcon,
  GridIcon,
  HistoryIcon,
  SlidersIcon,
  UsersIcon,
} from "./Icons";

/** Route of this module. Change here if you mount it somewhere else. */
export const REFERRAL_BASE = "/app/referral-programme";
/** Where the "Back to Back Office" link goes. Adjust to your ControlHub back-office route. */
export const BACK_OFFICE_HREF = "/app/backoffice";

/** Where the sidebar logo goes: the ControlHub module dashboard. */
export const DASHBOARD_HREF = "/dashboard";

const NAV = [
  {
    label: "Overview",
    href: `${REFERRAL_BASE}/overview`,
    icon: <GridIcon size={20} />,
  },
  {
    label: "Referrals",
    href: `${REFERRAL_BASE}/referrals`,
    icon: <UsersIcon size={20} />,
  },
  {
    label: "Settings",
    href: `${REFERRAL_BASE}/settings`,
    icon: <SlidersIcon size={20} />,
  },
  {
    label: "Approvals",
    href: `${REFERRAL_BASE}/approvals`,
    icon: <CheckSquareIcon size={20} />,
  },
  {
    label: "Audit log",
    href: `${REFERRAL_BASE}/audit-log`,
    icon: <HistoryIcon size={20} />,
  },
];

export default function ReferralShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { pendingCount, users, currentUser, setCurrentUserId, programmeOn } =
    useReferralProgramme();
  const active = NAV.find((n) => pathname?.startsWith(n.href)) ?? NAV[0];

  return (
    <div className={styles.layout}>
      <nav aria-label="Referral Programme" className={styles.sidebar}>
        <Link
          href={DASHBOARD_HREF}
          className={styles.sideBrand}
          aria-label="Back to ControlHub dashboard"
        >
          <span className={styles.sideLogo}>
            <GiftIcon size={22} />
          </span>
          <span>Referral Programme</span>
        </Link>
        <ul className={styles.sideList}>
          {NAV.map((item) => {
            const on = item.href === active.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className={`${styles.sideItem} ${on ? styles.sideItemActive : ""}`}
                >
                  {item.icon}
                  <span className={styles.sideLabel}>{item.label}</span>
                  {item.label === "Approvals" && pendingCount > 0 ? (
                    <span className={styles.sideBadge}>{pendingCount}</span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className={styles.sideStatus}>
          <span
            aria-hidden="true"
            className={`${styles.dot} ${programmeOn ? styles.dotLive : ""}`}
          />
          Programme {programmeOn ? "live" : "off"}
        </div>
      </nav>

      <div className={styles.page}>
        <div className={styles.inner}>
          <div className={styles.headerRow}>
            <div>
              <div className={styles.crumb}>
                Referral Programme / {active.label}
              </div>
              <h1 className={styles.title}>{active.label}</h1>
            </div>
            <div className={styles.headerMeta}>
              <span>Corridor: UK to Kenya (GBP → KES)</span>
              {/* DEMO ONLY: switch user to show maker-checker end to end. Remove when auth roles are wired. */}
              <label className={styles.demoUser}>
                <span>Demo · viewing as</span>
                <select
                  value={currentUser.id}
                  onChange={(e) => setCurrentUserId(e.target.value)}
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          {children}
        </div>
        <Toast />
      </div>
    </div>
  );
}
