# Service Directory: Architecture

## Runtime and roles

This JavaScript project uses Next.js 14 App Router, Prisma 5, PostgreSQL, Tailwind, and Leaflet/OpenStreetMap for branch maps. Public pages query active directory data on the server. Admin and user sessions are separate signed JWT cookies.

- **Visitor**: public search and active service/branch details; read-only.
- **User**: own private My Directory contacts only. Every contact query filters by the authenticated user ID. Disabled users are rejected promptly.
- **Admin**: existing `admin_session` authentication and write access to categories, services, branches, and account metadata. Admin APIs expose only a count of contacts, never contact contents.

## Data model

`Admin` and the directory models remain independent from user accounts. A `User` has a normalized unique email, optional password hash, optional Google subject, optional name, verification time, active flag, and timestamps. `UserContact` belongs to one user with cascade on permanent user deletion and contains `type` (`CELL` or `PTCL`), normalized `number`, optional description, and creation time. `AccountToken` stores only a SHA-256 hash, a `TokenType`, expiration, and use time.

`Service` has a required name, optional Cell/PTCL/WhatsApp, optional website URL/category, active status, and branches. `Branch` stores its city, location, and optional contacts. Category deletion conflicts while services reference it.

## Routes

### Public directory

- `/` — GET name search; active results only.
- `/service/[id]` — active service details and branch map/list when present.
- `/service/[id]/branch/[branchId]` — active branch and parent service contacts.

### User account

- `/signup`, `/login`, `/verify-email`, `/forgot-password`, `/reset-password`, `/my-directory`.
- `/api/auth/signup`, `/login`, `/logout`, `/me`, `/verify-email`, `/resend-verification`, `/forgot-password`, `/reset-password`.
- `/api/auth/google/start` and `/callback` use OAuth Authorization Code with PKCE, signed state, and a short-lived HttpOnly cookie.
- `/api/my-directory/contacts` supports owner-scoped list/create; `/[id]` supports owner-scoped delete.

### Admin

- `/admin/login`, `/admin`, `/admin/categories`, `/admin/services`, `/admin/services/[id]/branches`, `/admin/users`.
- `/api/admin/users` selects account metadata and contact counts only. All account mutations require `requireAdmin`.
- Existing category/service/branch mutation endpoints retain `requireAdmin` checks.

## Verification and email configuration

`EMAIL_VERIFICATION_ENABLED` is enabled only when its value is exactly `true`. When enabled, Resend sends verification and password reset emails. Configure a verified sending domain and set `RESEND_API_KEY`, `EMAIL_FROM`, and trusted `APP_URL` as server-only environment variables. Google sign-in uses `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and callback URI `{APP_URL}/api/auth/google/callback`. `USER_JWT_SECRET` can separate user JWT signing from the existing admin `JWT_SECRET`; role claims prevent token interchange.

Never commit secrets. Back up PostgreSQL regularly because user contacts are persistent private data.