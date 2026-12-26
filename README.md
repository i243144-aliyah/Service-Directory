# Service Directory

A server-rendered directory for services such as Jazz and Easypaisa. Visitors and signed-in users can search and view active services and branches. Registered users can keep a separate private My Directory of contact numbers.

## Stack and setup

Next.js 14 App Router (JavaScript), Prisma 5, PostgreSQL, Tailwind CSS, JWT sessions, and Resend for optional transactional email.

```powershell
npm install
Copy-Item .env.example .env
# Set local PostgreSQL and server configuration in .env
npx prisma migrate dev
npm run seed
npm run dev
```

See `.env.example` for variable names. Never commit real environment values. Back up the PostgreSQL database regularly; it contains user accounts and private contacts.

## Roles and routes

- **Visitor**: public read-only access to `/`, `/service/[id]`, and `/service/[id]/branch/[branchId]`.
- **User**: signs up at `/signup`, signs in at `/login`, and manages only their own contacts at `/my-directory`. User sessions use the separate `user_session` cookie. Users cannot access admin pages or directory write APIs.
- **Admin**: signs in at `/admin/login` using `admin_session`; manages categories, services, branches, and user account status at `/admin/users`.

A user account can use email/password and optionally Google. Account deletion removes its contacts; disabling the account preserves them and blocks use until re-enabled.

## Email verification and recovery

`EMAIL_VERIFICATION_ENABLED` is off by default. Only the exact string `true` enables email verification and password recovery. When disabled, signup verifies the account immediately. When enabled, signup sends a verification link, and forgot-password sends a one-hour reset link.

To enable email delivery later:

1. Verify your sending domain with Resend.
2. Set `RESEND_API_KEY`, `EMAIL_FROM`, and the trusted public origin in `APP_URL` on the server.
3. Set `EMAIL_VERIFICATION_ENABLED=true`.

Do not put these values in source control or client code.

## Google sign-in

Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL`, and optionally `USER_JWT_SECRET` in the server environment. Register this exact authorized redirect URI in Google Cloud:

`{APP_URL}/api/auth/google/callback`

The app uses OAuth Authorization Code with PKCE and validates state. Google sign-in is hidden unless both Google client variables are present.

## API overview

- `/api/auth/signup`, `/login`, `/logout`, `/me`, `/verify-email`, `/resend-verification`, `/forgot-password`, `/reset-password`, and `/google/start`, `/google/callback` handle user authentication.
- `/api/my-directory/contacts` lists and creates the current user’s contacts; `/api/my-directory/contacts/[id]` deletes only a contact owned by that user.
- `/api/admin/users` lists account metadata and contact counts, and supports admin-only enable/disable/delete. It never returns contact contents.
- Existing category, service, and branch APIs retain their public read behavior and admin-only writes.

Apply database changes with `npx prisma migrate dev` locally or `npx prisma migrate deploy` in production. For production build and start, use `npm run build` and `npm start`.