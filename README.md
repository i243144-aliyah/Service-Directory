# Service Directory

A small web app for publishing services (Jazz, Easypaisa, etc.) with helpline numbers
and other attributes — where the **operator can add new services *and* new attribute
fields after deployment**, with no code changes.

## How the "configurable after deployment" part works

Instead of hardcoding fields like `helplineNumber` on the Service model, attributes are
data, not schema:

- **AttributeDefinition** — the operator defines a field once (key, label, data type,
  required?, which categories it applies to). This is the "Helpline Number" field itself.
- **ServiceAttributeValue** — each service's actual value for a given attribute.
- Attribute definitions are **global by default** (apply to every service) and can
  optionally be scoped to specific categories.

Adding a brand-new field (say, "App Download Link") is just filling in a form at
`/admin/attributes` — no deploy required.

## Stack

Next.js 14 (App Router, JS) · Prisma · SQLite for local dev (swap to Postgres for
production) · Tailwind CSS · JWT-based single-admin auth (bcrypt + httpOnly cookie).

## Getting started

```bash
npm install
cp .env.example .env        # already done if you're reading this from the zip
npx prisma migrate dev --name init
npm run seed                 # creates an admin user + example data (Jazz, Easypaisa)
npm run dev
```

Visit:
- `http://localhost:3000` — public directory
- `http://localhost:3000/admin/login` — operator console (default admin from `.env`:
  `admin@example.com` / `ChangeMe123!` — **change these in `.env` before running seed**,
  or update the admin's password directly afterward)

## Typical setup order (as the operator)

1. **Categories** (`/admin/categories`) — e.g. "Telecom", "Mobile Wallets".
2. **Attributes** (`/admin/attributes`) — define reusable fields once, e.g.
   "Helpline Number" (type: phone, required, applies to all categories).
3. **Services** (`/admin/services`) — add a service, pick its category, fill in
   whichever attributes apply. The form renders inputs dynamically based on what
   you've defined.
4. **Branches** (optional, per service — click "Branches" next to a service in
   `/admin/services`) — for services with multiple physical locations (e.g. Jazz has
   a Karachi branch, a Lahore branch...). See below.

## Branches — multiple locations per service

A service can optionally have **branches**: physical locations, each with its own
city, address, and map pin.

- **A service with no branches** behaves exactly as a single entity — the public
  detail page shows its attributes directly, no map involved (this is how Easypaisa
  is seeded).
- **A service with branches** — the public detail page instead shows an interactive
  map (Leaflet + OpenStreetMap, no API key needed) with one pin per branch. Clicking
  a pin opens a popup with a link to that branch's own detail page, which shows the
  branch's own attribute values plus the service's shared ones (e.g. "Website").

**Attribute scope** — every attribute definition now has a "Applies at" setting:
- `service` scope: one value shared across the whole service (e.g. Website).
- `branch` scope: a separate value per branch (e.g. a branch's own phone number,
  its working hours).

To add branches to a service: go to `/admin/services`, click **Branches** next to
it, then **Add a new branch** — fill in a name/city/address, click the map to drop
the pin (or type an address into the search box above the map to jump there), and
fill in any branch-scoped attributes that apply.

The seed data demonstrates both cases: Jazz has 3 branches (Karachi, Lahore,
Islamabad) with their own phone numbers and hours; Easypaisa has none.

## Moving to production

- Switch `datasource db` in `prisma/schema.prisma` from `sqlite` to `postgresql`,
  point `DATABASE_URL` at a Postgres instance (Supabase/Neon free tiers work well),
  then run `npx prisma migrate deploy`.
- Set a strong, random `JWT_SECRET`.
- Deploy to Vercel (or any Node host) — `npm run build && npm start`.

## What's deliberately simple (and where to extend)

- **Auth**: one admin account via env-seeded credentials. If you need multiple staff
  logins or roles later, add a `role` column to `Admin` and check it in `requireAdmin`.
- **Images**: `logoUrl` is just a text field (paste a hosted image URL). Swap in
  Supabase Storage/Cloudinary if you want in-app uploads.
- **Validation**: basic per-type checks live in `lib/auth.js` (`validateAttributeValue`).
  Extend this if you add attribute types beyond text/phone/url/number/boolean/enum.
- **Audit log**: not included yet. If you want a change history, add an `AuditLog`
  model and write an entry inside each admin API route's mutation.
