# Service Directory

A server-rendered directory for services such as Jazz and Easypaisa. Administrators manage service and branch contact information; visitors can search active services and view details.

## Stack

Next.js 14 App Router (JavaScript), Prisma 5, PostgreSQL, Tailwind CSS, and JWT-based admin authentication.

## Getting started

```bash
npm install
Copy-Item .env.example .env
# Set DATABASE_URL, DIRECT_URL, JWT_SECRET, ADMIN_EMAIL, and ADMIN_PASSWORD in .env
npx prisma migrate dev
npm run seed
npm run dev
```

Open `/` for the public directory. To manage data, visit `/admin/login` directly and sign in with the administrator configured for your environment. There is no public registration flow.

## Data and admin workflow

A service has a required name and optional Cell, PTCL, WhatsApp, category, and logo URL. A branch belongs to a service and has its own name, city, optional address, map coordinates, and optional Cell, PTCL, and WhatsApp contacts. Service and branch contacts are stored in fixed database fields.

Setup order: **Categories → Services → optional Branches**. Create categories first if you want to classify services. Add services and their contact information, then add branches and map pins as needed.

Administrators are authenticated writers. Anonymous visitors are read-only: they can search and view active services and branches. All data mutations require an authenticated admin session.

## Production

Set PostgreSQL connection URLs and a strong `JWT_SECRET` in the hosting environment. Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` privately before seeding. Apply migrations with `npx prisma migrate deploy`, then build and start with `npm run build` and `npm start`.

See `.env.example` for the required variable names; do not commit environment values.
