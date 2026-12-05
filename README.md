# WholesaleOS — Virtual Wholesaling Platform

An all-in-one operating system for a virtual real estate wholesaling business.
It covers the full deal lifecycle: **acquisitions CRM → analysis → pipeline →
dispositions → contracts → close**, with marketing, tasks, and analytics layered
on top.

> ⚠️ The contract templates included are **educational examples, not legal
> advice**. Have a licensed attorney review any document before use.

## Features

### 📊 Dashboard
KPI overview — realized revenue, pipeline value, lead conversion, active buyers,
a pipeline funnel, a 6-month revenue chart, tasks due, newest leads, and a live
activity feed.

### 🎯 Acquisitions
- **Seller Leads CRM** — capture motivated sellers with contact + property info,
  lead source, motivation, temperature, status pipeline, notes, and a full
  activity timeline. One-click **convert lead → deal**.
- **Deal Pipeline** — Kanban board across stages (Lead → Contacted →
  Appointment → Offer → Under Contract → Assigned → Closed), per-deal P&L,
  inline economics editing, buyer assignment, and activity log.
- **Properties** — property records with valuation, **ARV-from-comps**
  estimation, comparable sales management, and links to leads/deals.
- **Deal Analyzer** — interactive **MAO / 70%-rule calculator**: Buyer MAO,
  your max offer to the seller, assignment fee, estimated flipper profit, and a
  rehab estimator by cost-per-sqft tier. Deep-links from any property.

### 💰 Dispositions
- **Cash Buyers CRM** — buyer profiles with a structured **buy box** (markets,
  property types, price range, min beds, max rehab, proof of funds).
- **Deal Matching** — pick a deal and see buyers **ranked by buy-box fit score**,
  assign with one click, and **blast** the deal to top-matching buyers.
- **Apollo.io integration** — **Discover Buyers** searches Apollo for investor
  prospects by market/keyword and imports them as buyers; **Enrich** reveals a
  buyer's verified email & phone (1 Apollo credit per match). Set `APOLLO_API_KEY`
  to enable. (Apollo targets businesses/professionals — not homeowner skip tracing.)

### 🔐 Authentication & roles
- Cookie-session login (HMAC-signed, scrypt-hashed passwords — no external deps).
- Three account types: **Master Admin** (everything + Team management),
  **Acquisition Manager** (leads, pipeline, properties, analyzer), and
  **Disposition Manager** (buyers, matching, marketing). Both managers share the
  dashboard, contracts, and tasks.
- Route protection via middleware; admins manage logins on the **Team & Access**
  page. Demo logins are shown on the sign-in screen.

### 📣 Operations
- **Marketing** — multi-channel campaigns (SMS, email, direct mail, cold call,
  RVM, PPC) with performance tracking (sent / delivered / responses / leads /
  cost / cost-per-lead) and reusable message **templates** with merge tags.
- **Contracts** — auto-generated purchase, assignment, JV, and option agreements
  from deal fields, with status tracking and a printable document view.
- **Tasks** — follow-ups with priority, due dates, overdue tracking, and links
  to leads/deals.

## Tech stack

- **Next.js 14** (App Router, React Server Components + Server Actions)
- **TypeScript** (strict)
- **Prisma** ORM with **SQLite** (zero external services — swap `DATABASE_URL`
  for Postgres in production)
- **Tailwind CSS**
- **Recharts** for analytics

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Create the database, generate the client, and seed demo data
cp .env.example .env        # or: echo 'DATABASE_URL="file:./dev.db"' > .env
npm run setup               # prisma generate + db push + seed

# 3. Run the dev server
npm run dev                 # http://localhost:3000
```

Useful scripts:

| Script | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (runs `prisma generate`) |
| `npm run db:seed` | Seed demo data |
| `npm run db:reset` | Wipe + re-push schema + reseed |
| `npm run setup` | One-shot generate + push + seed |

The seed creates a realistic demo workspace: 3 users, 8 properties, 9 seller
leads, 6 cash buyers, 8 deals across the pipeline, 5 marketing campaigns, 3
contracts, and 7 tasks.

## Deploy a public login URL (Vercel) — zero setup

The app deploys to **Vercel with no database setup at all** — no Neon, no
Storage step, no environment variables required. The build bakes a pre-seeded
SQLite snapshot into the deployment and the app copies it to the serverless
writable directory (`/tmp`) at runtime.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FStitch-sixtwosix%2FWholesaling-platform)

Steps:

1. Click **Deploy** (or go to vercel.com/new and import this repo).
2. Deploy. The build (`vercel-build`) creates a seeded SQLite database, bundles
   it, and builds the app.
3. Open the Vercel URL and sign in with the demo accounts below. That's it.

> **Demo persistence:** because the runtime database lives in `/tmp`, edits
> persist while a serverless instance stays warm but reset to the seeded
> snapshot over time. Perfect for a live demo / first deploy. For permanent
> storage, set a `DATABASE_URL` pointing at a hosted Postgres/LibSQL database
> and switch the datasource provider. Also set a strong `SESSION_SECRET` (an
> insecure default is used otherwise) before sharing the URL widely.

## Project structure

```
app/
  page.tsx            # Dashboard
  leads/              # Acquisitions CRM (reference module)
  pipeline/           # Deal pipeline (Kanban)
  properties/         # Properties + comps + ARV
  analyzer/           # MAO / deal calculator
  buyers/             # Cash buyers CRM
  dispositions/       # Deal-to-buyer matching & blasting
  marketing/          # Campaigns + templates
  contracts/          # Contract generation
  tasks/              # Tasks & follow-ups
components/           # Shared UI, forms, charts, nav
lib/
  db.ts               # Prisma client
  constants.ts        # Domain vocabulary (statuses, stages, colors)
  format.ts           # Currency / date / number formatting
  analyzer.ts         # MAO math, ARV from comps, buyer match scoring
  contracts.ts        # Contract template generation
prisma/
  schema.prisma       # Data model
  seed.ts             # Demo data
```

## Architecture notes

- **Server Actions** handle all mutations (create/update/delete) — no separate
  REST layer. Each module owns its `actions.ts`.
- **Server Components** read directly from Prisma; small **client components**
  handle interactive controls (status selects, calculators).
- Domain vocabulary (statuses, stages, channels) and their display colors live
  in `lib/constants.ts` so labels/badges stay consistent everywhere.

## Demo logins

| Role | Email | Password |
| --- | --- | --- |
| Master Admin | jordan@wholesaleos.com | admin123 |
| Acquisitions Manager | maya@wholesaleos.com | acq123 |
| Dispositions Manager | devon@wholesaleos.com | dispo123 |

> These passwords are only used by the throwaway SQLite demo. When the seed runs
> against a real (Postgres) database it uses `SEED_PASSWORD` if set, otherwise a
> random password printed in the build log. Always set a strong `SESSION_SECRET`.

## Roadmap / extension points

- Multi-tenant teams / organizations
- Homeowner skip-tracing via a property-data provider (BatchData, PropStream)
- Live SMS/email sending (Twilio / SendGrid) wired into campaigns
- E-signature integration for contracts (DocuSign / HelloSign)
- Document storage for property photos and signed docs
- Automated comps via an MLS/data provider
```
