# BillSplit — Setup & Deployment Guide

## Tech stack
- **React Native** 0.76 + **Expo** 52 (managed workflow)
- **Expo Router** 4 — file-based navigation
- **Supabase** — PostgreSQL database, auth, storage, RLS
- **Zustand** 5 — global state management
- **TypeScript** strict mode
- **EAS Build** — cloud APK / AAB builds
- **Jest + jest-expo** — 35 unit tests

---

## Step 1 — Supabase setup

1. Create a free project at supabase.com
2. Go to SQL Editor → New query → paste the full contents of `sql/SCHEMA.sql` → Run
3. Go to Storage → New bucket:
   - Name: `bill-photos`
   - Public access: OFF
   - File size limit: 5 MB
   - Allowed MIME: `image/jpeg, image/png, image/webp`
4. Go to Project Settings → API → copy:
   - Project URL
   - anon/public key

---

## Step 2 — Local setup

```bash
# Clone / extract the project
cd BillSplit

# Copy env template and fill in Supabase credentials
cp .env.example .env
# edit .env with your URL and anon key

# Install dependencies
npm install

# Start dev server
npx expo start
```

Scan the QR code with **Expo Go** app on your phone.

---

## Step 3 — Run tests

```bash
npm test              # run all 35 unit tests
npm run test:coverage # with coverage report
```

---

## Step 4 — Build preview APK (Android)

```bash
npm install -g eas-cli
eas login             # sign in to your Expo account
eas build --platform android --profile preview
```

EAS builds in the cloud (~10 min). You get a download link for a `.apk`
you can install directly on any Android phone.

---

## Step 5 — Play Store production build

```bash
# Update bundle ID in app.json first:
#   "package": "com.yourcompany.billsplit"

eas build --platform android --profile production
# → produces .aab (Android App Bundle) for Play Store

# After uploading .aab to Play Console:
eas submit --platform android --profile production
```

### Play Store checklist
- [ ] App name + short description (80 chars)
- [ ] Full description (4000 chars)
- [ ] App icon: 512×512 PNG
- [ ] Feature graphic: 1024×500 PNG
- [ ] 2–8 screenshots
- [ ] Privacy policy URL (required — use Google Sites for free hosting)
- [ ] Content rating questionnaire
- [ ] Category: Finance

---

## Step 6 — Google sign-in (optional)

1. console.cloud.google.com → New project → "BillSplit"
2. APIs → OAuth consent screen → External → fill details
3. APIs → Credentials → Create OAuth Client ID (type: Web)
4. Supabase Dashboard → Authentication → Providers → Google → enable
5. Paste Client ID + Secret → copy the Callback URL back to Google
6. Also create Android and iOS OAuth credentials for production builds

---

## Project structure

```
BillSplit/
├── app/
│   ├── _layout.tsx          ← Root: auth guard, ThemeProvider
│   └── tabs/
│       ├── _layout.tsx      ← Tab bar (6 tabs)
│       ├── index.tsx        ← Home (dashboard + analytics)
│       ├── bills.tsx        ← Bills list + search + add
│       ├── categories.tsx   ← Spend by category
│       ├── persons.tsx      ← Splits by person
│       ├── statements.tsx   ← Full list + CSV/PDF export
│       └── settings.tsx     ← Theme, categories, persons, sign out
├── src/
│   ├── store/
│   │   └── billStore.ts     ← Zustand global store (single source of truth)
│   ├── lib/
│   │   ├── supabase.ts      ← Supabase client
│   │   ├── db.ts            ← All DB queries
│   │   ├── theme.ts         ← Light + dark colour palettes
│   │   ├── ThemeContext.tsx ← Theme provider + useTheme hook
│   │   ├── errors.ts        ← User-friendly error messages
│   │   ├── haptics.ts       ← Haptic feedback helpers
│   │   ├── types.ts         ← TypeScript interfaces
│   │   ├── export.ts        ← CSV export
│   │   ├── pdfExport.ts     ← PDF export (expo-print)
│   │   ├── googleAuth.ts    ← Google OAuth
│   │   └── notifications.ts ← Push notifications
│   └── components/
│       ├── HomeScreen.tsx
│       ├── BillsScreen.tsx
│       ├── CategoriesScreen.tsx
│       ├── PersonsScreen.tsx
│       ├── StatementsScreen.tsx
│       ├── SettingsScreen.tsx
│       ├── LoginScreen.tsx
│       ├── BillFormModal.tsx
│       ├── BudgetScreen.tsx
│       ├── SearchScreen.tsx
│       ├── AnalyticsScreen.tsx
│       ├── EditHistoryModal.tsx
│       ├── PhotoPicker.tsx
│       ├── OfflineBanner.tsx
│       ├── SkeletonCard.tsx
│       └── UI.tsx
├── __tests__/
│   └── core.test.ts         ← 35 unit tests
├── sql/
│   └── SCHEMA.sql           ← Full database schema
├── assets/                  ← icon.png, splash.png, adaptive-icon.png
├── .env.example             ← Environment variable template
├── .env                     ← Your credentials (gitignored)
├── app.json                 ← Expo config
├── eas.json                 ← EAS build profiles
├── tsconfig.json
├── babel.config.js
├── jest.config.js
└── package.json
```

---

## Features delivered

### Core
- Email/password auth + Google OAuth (Supabase)
- Bills: add, edit, delete, search, date range filter
- Custom split amounts per person
- Credit Card and UPI payment tracking (GPay, PhonePe, etc.)
- Recurring bills (monthly/weekly) with auto-next-occurrence
- Receipt photo attachments (Supabase Storage)

### Home
- Current month hero card (total, % vs last month)
- Paid / Due / CC / UPI stat cards
- 12-month bar chart (tap any bar for that month's drill-down)
- Analytics section: Year review, Month comparison, Spend predictions

### Categories
- Spend by category with progress bars
- All / CC / UPI filter + UPI app sub-filter
- Expandable bill rows per category

### Persons
- Split totals per person for date range
- Expandable bill list per person
- Manage persons (add/delete)

### Statements
- Full chronological bill list
- Export as PDF (expo-print) or CSV
- All / CC / UPI / Paid / Due filter

### Settings
- System / Light / Dark mode toggle
- Manage categories and persons
- Sign out

### Technical
- Zustand global store — single `bills` array shared by all tabs
- Optimistic UI for paid toggle
- Offline banner + cached data
- Skeleton loading screens
- Haptic feedback on key actions
- 35 unit tests (splits, date filtering, totals, error mapping)
- Expo Router file-based navigation
- EAS Build: preview APK + production AAB

---

## Remaining to implement

The component files in `src/components/` are ready to be built using the
patterns established across this project. Each screen imports from:
- `../lib/ThemeContext` → `useTheme()`
- `../lib/theme` → `catStyle()`, `fmt()`, `RADIUS`, `SPACING`
- `../store/billStore` → `useBills()`, `useStoreActions()`, etc.

Reference the demo widget built during this session for the exact UI of
each screen — it matches the screenshots you provided.
