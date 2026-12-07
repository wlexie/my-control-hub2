# Referral Programme module (ControlHub)

Back-office module for the Tuma Referral Programme, Phase 1 (UK → Kenya).
It is its own module, alongside Back Office and Omnisupport, with its own sidebar.

All data is **static sample data** in `data/`. There is no backend yet, and the data
resets on a full page reload. It needs no packages beyond Next.js 15 and React.

## Pages

| Route | Page | Spec |
|---|---|---|
| `/referral-programme/overview` | Activity dashboard: funnel, budget, weekly trend, rewards, top referrers, discount usage, CSV export | DSH-01 to DSH-06 |
| `/referral-programme/referrals` | All referral records, status filter, search, CSV export, customer lookup with suspend/reinstate | BO-05, BO-06 |
| `/referral-programme/settings` | Programme on/off and all 12 settings; changes go to Pending approval | BO-01 to BO-04 |
| `/referral-programme/approvals` | Maker-checker queue and history | BO-03, R24 |
| `/referral-programme/audit-log` | Every proposed, approved and rejected change, every suspension and programme switch | BO-07 |

`/referral-programme` redirects to the Overview.

## Adding it to ControlHub

1. Copy the whole `referral-programme` folder into ControlHub's `app` folder, next to
   `backoffice` and `omnisupport`:

   ```
   app/
   ├── backoffice/
   ├── omnisupport/
   └── referral-programme/   ← this folder
   ```

   If your project uses `src/app`, put it in `src/app` instead.

2. If you added the earlier version under `app/backoffice/referral-programme`, delete that
   folder. This one replaces it.

3. Open `components/ReferralShell.tsx` and check the two constants at the top:
   - `REFERRAL_BASE`: the module's route (`/referral-programme`). Change it only if you mount the folder elsewhere.
   - `BACK_OFFICE_HREF`: where the sidebar's "Back Office" link goes (`/backoffice`). Set it to your real back-office landing route.

4. Add a way to reach the module, the same way users reach Omnisupport (module switcher,
   menu or back-office sidebar link) pointing to `/referral-programme`. `GiftIcon` in
   `components/Icons.tsx` matches the design.

5. If ControlHub protects routes in `middleware.ts` with a `matcher` list, add
   `/referral-programme/:path*` to it so the module needs a login like the others.

6. Run `npm run dev` and open `/referral-programme`.

The module uses ControlHub's existing font from the root layout. All styles are in
`referral.module.css` (a CSS Module), so no global CSS changes.

## Folder structure

```
referral-programme/
├── layout.tsx                  Module layout: state provider + sidebar shell
├── page.tsx                    Redirects to /overview
├── referral.module.css         All styles for the module
├── types.ts                    Types, following the spec's data model (6.1)
├── overview/                   Dashboard
├── referrals/                  Referral list
├── settings/                   Settings
├── approvals/                  Approvals
├── audit-log/                  Audit log
├── components/
│   ├── ReferralShell.tsx       Sidebar, header, demo user switcher
│   ├── CustomerDrawer.tsx      Customer lookup + suspend/reinstate
│   ├── ProposeChangeDrawer.tsx Propose change + live preview
│   ├── ConfirmDialog.tsx, Toast.tsx, Avatar.tsx, StatusPill.tsx, Icons.tsx
├── context/
│   └── ReferralProgrammeContext.tsx   Shared demo state and actions
├── data/                       SAMPLE DATA – replace with API calls
│   ├── mockData.ts             Settings, change requests, demo users
│   ├── overviewData.ts         Dashboard figures
│   └── referralData.ts         Customers, referrals, allowances, transactions, audit seed
└── utils/                      Formatting, preview maths, CSV export
```

## Demo script

1. **Overview.** Switch the period between November and October, filter Top referrers, and export the CSV.
2. **Settings.** On **Discount**, click Propose change. Type `1.5` to see the hard-cap error, then `0.45` to see the preview. Add a reason and submit.
3. **Approvals.** Your change can't be approved by you. Use **Demo · viewing as** to switch to Grace and approve it. Settings now shows 0.45% live.
4. **Referrals.** Filter by status. Click **Amina Hassan** to open her lookup: her code, her referrals, allowances by status, and transactions. Click **Suspend referrer**, give a reason, and her Available reward becomes Frozen. Click **Kevin Otieno** to see a suspended referrer and code.
5. **Audit log.** Everything you just did is listed with who, when, before → after and the reason. Filter it or export it.

Note: the Referrals page holds a small sample of records, so its numbers are lower than the
Overview's monthly totals.

## Before going live

- Remove the **Demo · viewing as** switcher in `components/ReferralShell.tsx` (marked `DEMO ONLY`) and use the logged-in user and their roles.
- Replace everything in `data/` with API calls. The context in `context/ReferralProgrammeContext.tsx` is where the actions (propose, approve, reject, suspend, reinstate, programme on/off) would call the backend.
- Open questions from the spec still to agree: allowed ranges for settings other than the 1.00% discount cap, whether the on/off switch needs approval, and which roles can propose, approve and suspend.
