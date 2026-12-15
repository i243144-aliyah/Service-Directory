# Service Directory: Architecture and Change Prompts

## 1. Project overview

This is a server-rendered service directory built with Next.js 14 App Router. The public site lets visitors find active services and view service or branch details. An authenticated single administrator maintains categories, attribute definitions, services, and branch locations.

The repository is a JavaScript application. Next.js renders pages and handles API routes; Prisma reads and writes PostgreSQL; Tailwind CSS supplies styling. Leaflet and React Leaflet render branch maps. The code is organized under `app/`, shared UI under `components/`, database and auth helpers under `lib/`, and the Prisma schema, migration, and seed under `prisma/`.

## 2. Runtime and technology

- **Next.js 14 App Router / React 18:** server and client components, route segments, layouts, and HTTP handlers.
- **Prisma 5:** typed database access through a shared client in `lib/prisma.js`.
- **PostgreSQL:** configured through `DATABASE_URL` and `DIRECT_URL` in `prisma/schema.prisma`.
- **Tailwind CSS 3:** utility styling; global colors and card treatment are in `app/globals.css`.
- **Authentication:** bcryptjs password verification, jsonwebtoken signed session token, and an HTTP-only cookie.
- **Maps:** Leaflet / React Leaflet with client-only loading wrappers; map tiles use OpenStreetMap.

Package scripts: `npm run dev`, `npm run build`, `npm start`, and `npm run seed`. The seed creates/updates the admin account and example categories, service attributes, services, and Jazz branch records.

## 3. Request and rendering architecture

```text
Browser
  ├── Public pages: /(site), /service/[id], /service/[id]/branch/[branchId]
  ├── Admin pages: /admin/* (login at /admin/login)
  └── JSON API: /api/*
          │
          ├── Next.js App Router page/server components and route handlers
          ├── lib/auth.js: JWT sign/verify, cookie name, API authorization, value validation
          └── lib/prisma.js → Prisma Client → PostgreSQL
```

`app/layout.js` defines the sole document shell (`html` and `body`). The public route group `app/(site)` has its own header and content layout. The `app/admin` segment has a separate admin header/layout and login/dashboard/data management screens. Route groups do not appear in URLs: `app/(site)/page.js` is `/`.

Public homepage and detail pages access Prisma directly from server components. Admin screens are mostly client components that call same-origin JSON endpoints. API handlers perform database operations and return JSON.

## 4. Data model

The schema is in `prisma/schema.prisma`.

| Model | Purpose and relationships |
|---|---|
| `Admin` | One or more administrator records; unique email and bcrypt password hash. The current UI/workflow is designed for a single admin. |
| `Category` | Named, ordered grouping. A category has services and category-to-attribute scope rows. |
| `AttributeDefinition` | Reusable configurable field: unique machine key, label, data type, scope, required flag, display order, optional enum choices. This is a data-driven schema so fields can be added without changing tables/code. |
| `CategoryAttribute` | Join table limiting an attribute to selected categories. No scope rows means the attribute applies globally. |
| `Service` | Named active/inactive service, belongs to one category, may have a logo URL, service-scoped values, and branches. |
| `Branch` | Active/inactive physical location belonging to a service; name, city, optional address, latitude and longitude; has branch-scoped values. |
| `ServiceAttributeValue` | String value linked to an attribute and either a service or branch. Unique constraints prevent duplicate values per attribute and target. |

Supported attribute data types are `text`, `phone`, `url`, `number`, `boolean`, and `enum`. Values are persisted as strings and interpreted for validation/display using the definition. `scope` is `service` for a value shared by the service or `branch` for a value specific to a location.

Data relationships cascade on deletion from attributes to values, categories to category scopes, services to branches, and service/branch to their values. A category with services cannot be deleted through the API.

## 5. URL and page map

### Public pages

- `/` — search/filter form and service result cards. Currently the server query returns every active service when no search term or category is supplied.
- `/service/[id]` — active service details, service-scoped attributes, and a map/list entry point when it has active branches.
- `/service/[id]/branch/[branchId]` — active branch details plus the parent service''s shared attributes. Invalid, inactive, or mismatched records use not-found behavior.

### Admin pages

- `/admin/login` — email/password login.
- `/admin` — dashboard counts and setup links.
- `/admin/categories` — category maintenance.
- `/admin/attributes` — reusable attribute definition maintenance.
- `/admin/services` — service maintenance.
- `/admin/services/[id]/branches` — branch maintenance for a service.

The current public site layout in `app/(site)/layout.js` exposes an “operator console” link to `/admin`. This is discoverability/navigation only; it is not the authorization boundary.

## 6. API map and access

All handlers are under `app/api`. GET endpoints expose public active directory data where needed. Mutating endpoints call `requireAdmin(request)` and return HTTP 401 when the JWT cookie is missing or invalid.

| Endpoint | Public behavior | Admin behavior |
|---|---|---|
| `POST /api/admin/login` | Verifies email/password against bcrypt hash; sets `admin_session` JWT cookie. | N/A |
| `POST /api/admin/logout` | Clears the session cookie. | N/A |
| `GET /api/categories` | Lists categories. | Same response. |
| `POST /api/categories` | 401. | Creates a category. |
| `PATCH /api/categories/[id]`, `DELETE /api/categories/[id]` | 401. | Updates/deletes; delete conflicts if services still use it. |
| `GET /api/attributes` | Lists attribute definitions and category scopes. | Same response. |
| `POST /api/attributes` | 401. | Creates a validated data-driven field. |
| `PATCH /api/attributes/[id]`, `DELETE /api/attributes/[id]` | 401. | Updates selected metadata or deletes the definition and related values. |
| `GET /api/services?q=&categoryId=&includeInactive=` | Lists active services, optionally filtered. | With valid auth and `includeInactive=true`, includes inactive services. |
| `POST /api/services` | 401. | Creates a service and service-scoped values. |
| `GET /api/services/[id]` | Returns service details (current handler does not itself exclude inactive service). | Same endpoint. |
| `PATCH /api/services/[id]`, `DELETE /api/services/[id]` | 401. | Updates/deletes service and service-scoped values. |
| `GET /api/branches?serviceId=&includeInactive=` | Lists active branches of a service. | Valid auth plus includeInactive can include inactive branches. |
| `POST /api/branches` | 401. | Creates a branch and branch-scoped values. |
| `GET /api/branches/[id]` | Returns active branch and inherited service values; unavailable if branch/service inactive. | Same endpoint. |
| `PATCH /api/branches/[id]`, `DELETE /api/branches/[id]` | 401. | Updates/deletes branch and branch values. |

Attribute value validation lives in `lib/auth.js`; it currently validates phone, URL, number, and boolean formats. Required values are checked in service/branch write handlers.

## 7. Authentication and authorization design

- Cookie name: `admin_session`.
- Successful login looks up the admin by email, verifies the password with bcrypt, signs a JWT lasting seven days, and sets it as HTTP-only, SameSite=Lax, path `/`; secure is enabled in production.
- `lib/auth.js` provides `signAdminToken`, `verifyAdminToken`, and `requireAdmin`. All write API routes use `requireAdmin`.
- `middleware.js` matches `/admin/:path*` and redirects requests without a cookie to `/admin/login`, except the login page. The middleware only checks cookie presence because JWT verification uses Node crypto; a present but invalid token is not fully rejected there.
- `app/admin/layout.js` verifies the token server-side to decide whether to show admin navigation. The comment correctly states that API mutation checks are the actual data protection.
- Environment: `.env.example` documents required configuration; production should use a strong `JWT_SECRET` and non-default admin credentials. The current helper has a development fallback secret, so deployment must set the secret.

**Security implication for the requested navigation change:** hiding/removing a public link is good interface hygiene but does not make a URL private. Keep the login route and server-side authorization. Protect every admin page (including direct visits) by verified session, and keep authorization on every write API. Never rely on a hidden URL or client-side conditional display alone.

## 8. Admin data-entry workflow

1. Admin signs in at `/admin/login`.
2. Creates categories.
3. Defines reusable fields, selecting data type, required status, scope, order, and optional category scope.
4. Creates services, selects a category, and fills relevant service-level values.
5. Optionally creates branches, map pins, and branch-level values.
6. Public visitors search active services and follow result links to service or branch details.

Admin forms in `app/admin/**` fetch category/attribute/service data from the API. The service and branch forms generate value inputs from applicable attribute definitions. Map UI is in `components/AdminMapPicker.js`; public map UI uses `components/BranchMap.js` and `components/BranchMapClientOnly.js`.

## 9. Environment and deployment configuration

- `DATABASE_URL`: PostgreSQL connection string.
- `DIRECT_URL`: direct PostgreSQL connection string used by Prisma migrations/client configuration.
- `JWT_SECRET`: production signing secret; set to a strong random value.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`: seed credentials; configure securely before running seed.

The checked-in Prisma datasource and migration provider are PostgreSQL. README contains an outdated SQLite reference in its stack/setup prose; use the schema and migration as the source of truth. Do not expose or copy values from local `.env` into documentation.

## 10. Current behavior relevant to requested changes

1. The public layout renders a visible “operator console” anchor to `/admin`.
2. Admin entry forms already exist under `/admin`; they are not implemented as part of the public homepage.
3. Middleware currently guards `/admin/*` except `/admin/login`, but its first check is cookie presence only; layout verifies JWT for chrome, and APIs verify JWT for writes.
4. Homepage `app/(site)/page.js` reads `q` and `category`, but its Prisma query has no gating condition when both are blank, so every active service appears initially.
5. Homepage empty results currently say “No services match yet. Try clearing the filters.” The requested UX needs distinct initial, found, and not-found states.
6. Homepage form uses GET submission, so search state is represented in URL query parameters. Retain this simple behavior unless there is a concrete project requirement to change it.

## 11. Recommended implementation approach

Keep a single public homepage and the existing admin application. Remove the operator-console anchor from the public header. Admin users can access the sign-in page through a direct bookmarked URL `/admin/login`; a small non-public deployment/operator runbook can record it. The login route must remain accessible without a session. Continue to protect all other admin pages and every mutating API server-side. If improving the access boundary, have the admin layout redirect when token verification fails and audit every protected route/API; do not treat link removal as security.

For search, use explicit homepage UI states based on a trimmed, non-empty submitted `q` value:
- No submitted search term: show an instructional default message and no service cards.
- Search submitted and one or more active services match: show only the matching cards.
- Search submitted and no active services match: show a polite apology/no-data message and no cards.

Do not show cards on initial page load. To match the stated behavior exactly, category selection alone should not reveal cards; results appear only after a non-empty service search term is submitted. Preserve category as an optional refinement applied together with the search term. Ignore whitespace-only `q` as an empty search. Preserve active-service filtering, ordering, links, and service/branch details. Do not change the API''s authorization or directory semantics as part of this UI task.

## 12. Implementation-ready prompts

### Prompt A — remove public admin navigation and preserve secure admin entry

> You are a senior Next.js engineer working in this existing repository. First inspect the current App Router layouts, middleware, authentication helper, admin pages, and all API route handlers. Then implement the access/navigation change below with the smallest coherent set of edits.
>
> **Goal**
> - The public navigation must no longer show an “operator console” or any link/button that reveals or links to the admin area.
> - The administrator must retain a usable manual data-entry interface, accessible by visiting the existing sign-in route `/admin/login` directly and authenticating. Do not create a public registration flow.
> - After successful authentication, the admin can use the existing dashboard and category, attribute, service, and branch forms.
> - Public visitors must not be able to view protected admin pages or perform admin mutations.
>
> **Repository facts to preserve**
> - Public layout: `app/(site)/layout.js`; currently contains the operator-console anchor.
> - Admin pages: `app/admin/**`; sign-in is `app/admin/login/page.js`.
> - Session cookie and JWT helpers: `lib/auth.js`; login/logout handlers: `app/api/admin/login/route.js`, `app/api/admin/logout/route.js`.
> - Page middleware: `middleware.js`; protected data mutations use `requireAdmin(request)` in API handlers.
> - Admin data-entry UI and APIs already exist. Reuse them; do not replace them with a new form, auth provider, database, or route scheme.
>
> **Required changes**
> 1. Remove the admin link from the public-site header. Do not replace it with another public link, button, menu item, or visible admin URL.
> 2. Keep `/admin/login` reachable without a session. Keep the login/logout flow and existing admin screens.
> 3. Ensure every `/admin/*` page other than the login page requires a valid signed admin session, including direct URL visits. A missing or invalid/expired JWT must redirect to `/admin/login`; do not accept cookie presence alone as proof of authorization. Use server-side verification compatible with the existing Next.js runtime; do not import Node-only JWT verification into Edge middleware.
> 4. Keep server-side `requireAdmin` checks on every admin create/update/delete API handler. Do not weaken, remove, or replace them with client-side checks. Public GET endpoints that are intentionally public must continue to work.
> 5. Do not add admin self-registration or expose credentials, secrets, or a new default password. Do not put sensitive credentials in source files or documentation.
> 6. Preserve public navigation and all existing admin workflows other than removing the public admin entry link and enforcing valid-session page access.
>
> **Acceptance criteria**
> - The public header has no operator/admin entry point.
> - Visiting `/admin/login` signed out displays the login form.
> - Visiting `/admin`, `/admin/categories`, `/admin/attributes`, `/admin/services`, or a branch-management page without a valid session redirects to login.
> - A forged, expired, or invalid session cookie does not grant access.
> - Successful login grants access until token expiry; logout clears access.
> - Unauthenticated POST/PATCH/DELETE requests for admin data still return 401. Authenticated admin CRUD continues using existing screens and APIs.
> - No credentials or secrets are added to client bundles or committed documentation.
>
> Inspect the actual implementation before editing, make the changes, then report changed files and describe how each acceptance criterion was checked. Do not redesign unrelated pages.

### Prompt B — make public results appear only after search

> You are a senior Next.js App Router engineer working in this existing repository. Inspect `app/(site)/page.js`, the public layout and service detail routes, and the service schema/API behavior before editing. Implement the homepage search-state behavior without changing unrelated features.
>
> **Goal**
> The public homepage must not reveal any service cards on first load. Visitors should see a clear instruction to search. After a non-empty service name search is submitted, show matching active services; when there are no matches, show a polite apology that the requested service data is unavailable.
>
> **Required homepage states**
> 1. **Initial/empty search:** if `q` is missing, empty, or whitespace-only after trimming, render the search form and a short instructional message such as “Search for a service or app to see available information.” Render zero service result cards, even though active services exist in the database.
> 2. **Search with matches:** after a non-empty search is submitted, query only active services whose names match the search term. Render the existing service result cards for those matches only. Keep the existing category label, branch count, attribute preview, card link, and alphabetical ordering.
> 3. **Search with no matches:** after a non-empty search is submitted but no active service matches, render no cards and a polite apology such as “Sorry, we don’t have information for that service yet.” Keep the form and entered search term visible so the visitor can try another search.
>
> **Search and filter behavior**
> - Preserve the current GET-based form and query-string behavior.
> - Trim `q` before deciding whether a search was submitted and before using it in the query.
> - Category selection may refine a submitted text search, but category selection alone must not display results. If no non-empty `q` exists, show the initial instructional state regardless of category query parameter.
> - Search remains by service name, case behavior should remain whatever the existing database query currently provides, and only active services may appear publicly.
> - Do not use all services as a fallback when the search is empty.
>
> **Constraints**
> - Keep the scope focused on the public homepage. Do not alter admin pages, authentication, database schema, seed data, APIs, or service/branch detail behavior.
> - Keep server-side data fetching and avoid sending the full service catalog to the browser before a search.
> - Avoid adding a client-side library or changing to live/autocomplete search.
> - Use accessible, semantic text and preserve the existing visual style and responsive layout.
>
> **Acceptance criteria**
> - Opening `/` with no query shows the form plus instructional text and zero service cards.
> - Opening `/?q=%20%20%20` behaves as empty search and shows zero cards.
> - Submitting a matching service name shows only matching active service cards.
> - Submitting an unknown service name shows the apology state and zero cards.
> - Inactive services never appear in results.
> - A category-only URL shows the instructional state and no cards; a category plus search term filters matching results by both conditions.
> - Existing result links still lead to the same service detail pages, including branch/map behavior.
>
> After implementation, list the files changed and explain how each acceptance criterion was verified. Keep changes limited to this request.

## 13. Suggested manual entry instructions for the administrator

1. Deploy/configure the app with a strong `JWT_SECRET`, production database URL, and private seed credentials.
2. Run the project''s migration and seed process in the deployment environment according to its hosting setup.
3. Open the site at `/admin/login` directly; the public site intentionally has no admin link.
4. Sign in, then use the admin console setup order: categories → attribute definitions → services → optional branches.
5. Bookmark `/admin/login` privately for operator convenience; never treat the bookmark or hidden URL as a security control.

