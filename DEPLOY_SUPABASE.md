# Putting the app online with Supabase

## What goes where

Supabase holds the **database** only. It does not run this Express backend or host the website.

| Part | Where it runs |
|---|---|
| Database | Supabase |
| Backend (`backend/`) | A Node.js host, such as Render |
| Website (`frontend/`) | A static site host, such as Render, Netlify or Vercel |

## 1. Create the database

1. Create a project at supabase.com and save its database password.
2. In the project, press **Connect** and copy the **Session pooler** connection string (port 5432).
   The direct connection needs IPv6, which many networks and hosts do not have.
3. Put your password into the string. Characters such as `@ # / :` must be URL-encoded (`@` becomes `%40`).

## 2. Create the tables and the admin

Run this from your computer. It asks for the two secrets so they are not saved in your shell history.

```bash
cd backend
read -rsp "Supabase connection string: " DATABASE_URL; echo
read -rsp "New admin password (12+ characters): " ADMIN_PASSWORD; echo
export DATABASE_URL ADMIN_PASSWORD
npm run migrate && npm run seed
unset DATABASE_URL ADMIN_PASSWORD
```

This starts an empty shop: opening hours, three services and the user `admin`. Your local bookings are not copied.

## 3. Deploy the backend

Root folder `backend`, build command `npm install`, start command `npm start`. Set these on the host:

| Variable | Value |
|---|---|
| `DATABASE_URL` | The session pooler string |
| `JWT_SECRET` | A new long random value, for example from `openssl rand -hex 32` |
| `JWT_EXPIRES_IN` | `8h` |
| `CLIENT_ORIGIN` | The website's address, without a `/` at the end |
| `NODE_ENV` | `production` |
| `TZ` | `Africa/Addis_Ababa` |

## 4. Deploy the website

Root folder `frontend`, build command `npm install && npm run build`, publish folder `dist`.

- Set `VITE_API_URL` to the backend address followed by `/api`. It is read at build time, so rebuild after changing it.
- Add a rewrite of `/*` to `/index.html`, or refreshing a page such as `/book` shows "not found".

## 5. Check it

- Book a test appointment, approve it as admin, and compare the queue numbers.
- In Supabase, the Table Editor should show **RLS enabled** on every table.
- Never put the Supabase connection string or secret keys in the frontend or in Git.

## Before real customers use it

- **Phone lookup is open:** anyone who knows a number can see that customer's bookings.
- **No attempt limits:** nothing slows down password guessing or spam bookings.
- **Server certificate:** the connection is encrypted, but the backend does not verify Supabase's certificate.
