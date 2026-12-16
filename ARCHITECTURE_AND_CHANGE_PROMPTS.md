# Service Directory: Architecture

## Runtime and request flow

This JavaScript application uses Next.js 14 App Router, Prisma 5, PostgreSQL, and Tailwind CSS. Public page components fetch directory data server-side. Admin screens submit changes to same-origin API routes. Branch maps use Leaflet and OpenStreetMap tiles.

The public route group serves `/` and service/branch detail pages. `/admin/login` is the direct sign-in entry; other admin pages require an authenticated session. API mutation handlers enforce admin authorization on the server.

## Data model

- **Admin**: email and password hash for administrator sign-in.
- **Category**: named, ordered service grouping.
- **Service**: required name; nullable Cell, PTCL, WhatsApp, category, and logo URL; active status; timestamps. A service has branches.
- **Branch**: service, name, city, optional address, latitude/longitude, nullable Cell/PTCL/WhatsApp contacts, active status, timestamps.

Service and branch contacts are fixed fields. A category cannot be deleted through the API while services reference it. Deleting a service removes its branches according to the existing database relation behavior.

## Pages

### Public

- `/` — GET search form. Empty search shows instructions and no results; a submitted name search returns matching active services.
- `/service/[id]` — active service contact details and, when present, active branch map/list.
- `/service/[id]/branch/[branchId]` — active branch contacts and parent service contacts. Invalid, inactive, or mismatched records use not-found behavior.

### Admin

- `/admin/login` — admin sign-in.
- `/admin` — dashboard and setup links.
- `/admin/categories` — category management.
- `/admin/services` — service contact entry and management.
- `/admin/services/[id]/branches` — branch contact and map-pin management.

Admin setup order: **Categories → Services → optional Branches**.

## API map and authorization

GET endpoints used by the public directory remain available to anonymous visitors and return only active service/branch records where applicable. Category listing is public for forms and labels.

- `/api/admin/login` and `/api/admin/logout` handle the existing session flow.
- `/api/categories` supports public listing and admin-only create/update/delete. Category deletion conflicts while services use the category.
- `/api/services` supports public search/list and admin-only create/update/delete. Admin list requests may include inactive services.
- `/api/branches` supports public active branch reads and admin-only create/update/delete. Admin list requests may include inactive branches.

Every POST, PATCH, and DELETE handler checks the signed admin session with `requireAdmin(request)` and returns 401 when unauthenticated. Public pages do not expose write forms.

## Configuration and operations

Prisma uses PostgreSQL configured through `DATABASE_URL` and `DIRECT_URL`. Authentication uses `JWT_SECRET`; seed configuration uses `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Set these values through the environment and consult `.env.example` for variable names. Never commit credentials or environment values.

Useful scripts: `npm run dev`, `npm run build`, `npm start`, `npm run seed`, and Prisma migration commands.
