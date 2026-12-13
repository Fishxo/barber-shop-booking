# Developer guide

Read this before you change anything. It describes the code as it is now.

`PROJECT_GUIDE.md`, `LEARNING_GUIDE.md` and `README.md` are older and partly out of date
(for example, they still describe the old tracking page). Where they differ from this file, trust this file and the code.

## 1. What the app does

A booking website for a barber shop called **Sol Barbershop**.

- A **customer** picks a service, date and time, gives a name and phone number, and sends a request. No account is needed.
- The **barber** (the admin) approves or rejects it.
- The customer then sees a **queue number** and how many people are before them.

The site works in **English and Amharic**.

## 2. Tech stack

| Part | Tools |
|---|---|
| Frontend (`frontend/`) | React 19, Vite, Tailwind CSS 4, React Router, Axios |
| Backend (`backend/`) | Node.js, Express 5, `pg` with plain SQL (no ORM), JWT, bcrypt |
| Database | PostgreSQL |

JavaScript only, no TypeScript. You need a recent Node.js (22 works) and PostgreSQL (16 works).

## 3. Run it on your machine

Create a database, then set up the backend:

```bash
createdb -h localhost -U postgres barbershop
cd backend
cp .env.example .env      # then edit DATABASE_URL and JWT_SECRET
npm install
npm run migrate           # creates or updates the tables
npm run seed              # opening hours, three services, one admin
npm run dev               # API on http://localhost:5000, restarts on changes
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev               # website on http://localhost:5173
```

- The admin page is at `/admin/login`. The development username and password are set in `backend/src/seed.js`.
- `npm run seed` never overwrites existing rows.
- The frontend calls `http://localhost:5000/api` unless you set `VITE_API_URL` in `frontend/.env`.
- `npm start` runs the backend **without** auto-restart. If you use it, restart after every backend change.

## 4. How the code is organised

```text
backend/
  migrations/001_initial_schema.sql   all tables, plus the double-booking trigger
  src/
    server.js, app.js                 startup and route mounting
    routes/                           URL -> controller, and which URLs need login
    controllers/                      read the request, send the response
    services/appointmentService.js    booking rules (start here)
    models/                           all SQL
    middleware/                       admin login check, error handling
    utils/                            phone rule, booking reference
frontend/src/
    App.jsx                           page routes
    pages/                            one file per screen
    components/                       shared pieces and admin tabs
    services/api.js                   Axios client, adds the admin token
    context/AdminContext.jsx          admin login state
    i18n/                             English / Amharic
```

A request travels like this:

```text
page -> services/api.js -> route -> controller -> service -> model -> PostgreSQL
```

Simple requests skip the service layer and go from controller to model.

## 5. Pages

| URL | File | What it is |
|---|---|---|
| `/` | `HomePage.jsx` | Landing page and gallery |
| `/services` | `ServicesPage.jsx` | Service list |
| `/book` | `BookingPage.jsx` | Booking form |
| `/confirmation` | `ConfirmationPage.jsx` | Shown after sending a request |
| `/my-appointments` | `MyAppointmentsPage.jsx` | Look up bookings by phone number |
| `/admin/login` | `AdminLoginPage.jsx` | Admin sign in |
| `/admin` | `AdminDashboard.jsx` | Admin tabs |

Admin tabs: **Requests** (approve or reject, one or many), **Queue** (today's line),
**Overview** (counts), **Appointments** (table, mark completed, reset), **Services**
(add, edit, hide) and **Availability** (open and closed days).

## 6. Database

| Table | Holds |
|---|---|
| `admins` | Name, username, password hash |
| `services` | Name, description, price, length in minutes, `is_active` |
| `barbers` | Name and `is_active`; at least one stays shown |
| `appointments` | Customer name and phone, service, date, start and end time, status, reference |
| `business_hours` | Weekly hours, one row per weekday (0 = Sunday) |
| `date_overrides` | Hours or closure for one specific date |

Appointment status: `PENDING` → `APPROVED` or `REJECTED`, then `COMPLETED` or `CANCELLED`.
The server does **not** enforce this order. The admin can set any status from any other.

## 7. Rules you must not break

1. **One customer per barber at a time.** Two `PENDING` or `APPROVED` bookings of the same barber can never overlap.
   This is checked in `appointmentModel.js` **and** by a database trigger. Change both together.
2. **The queue is first come, first served.** The number is ordered by `created_at` (when the request was made),
   **not** by the chosen time. Each barber has their own line, and it restarts each day. It is calculated, never stored (`QUEUE_NUMBER` in `appointmentModel.js`).
3. `PENDING`, `APPROVED` and `COMPLETED` bookings have a number. Rejected and cancelled ones do not, so later numbers move up.
4. **"People before you"** counts only `APPROVED` bookings that asked earlier on the same day.
5. **A date override wins** over the weekly hours.
6. **Time choices.** The dropdown suggests a time every 30 minutes. A customer can also type a custom time,
   which must fit opening hours, be in the future and not overlap.
7. **Phone numbers** for new bookings are 10 digits starting with `09` or `07`. The rule is in
   `backend/src/utils/phone.js` and again in the input in `BookingPage.jsx`. Lookup accepts any number so old records still work.
8. **Dates are plain `YYYY-MM-DD` text.** `config/database.js` stops `pg` turning them into `Date` objects,
   which would shift the day by timezone. Don't use `toISOString()` for "today"; use `utils/date.js`.
9. **The backend checks everything.** Frontend validation is only for convenience.

## 8. API

Public:

| Method and path | Purpose |
|---|---|
| `GET /api/services` | Active services |
| `GET /api/business-hours` | Weekly hours |
| `GET /api/appointments/availability?serviceId=&date=` | Suggested times |
| `POST /api/appointments` | New request: `serviceId`, `appointmentDate`, `startTime`, `customerName`, `customerPhone` |
| `GET /api/appointments/track/:phone` | All bookings for a phone number |
| `POST /api/admin/login` | Returns a token |

Admin only (send `Authorization: Bearer <token>`):

| Method and path | Purpose |
|---|---|
| `GET /api/admin/appointments` and `/:id` | List and details |
| `PATCH /api/admin/appointments/:id/status` | Change status |
| `POST /api/admin/appointments/reset` | Delete bookings: `scope` is `history` or `all`, `confirm` is `RESET` |
| `GET`, `POST`, `PUT`, `DELETE /api/admin/services` | Manage services (delete only hides) |
| `GET`, `PUT /api/admin/business-hours` | Weekly hours |
| `GET /api/admin/business-hours/dates`, `PUT` and `DELETE .../dates/:date` | One-date settings |

## 9. Translations

The **English sentence is the key**:

```jsx
const { t } = useLanguage()
<p>{t('No new requests.')}</p>
<p>{t('{n} people before you', { n: 3 })}</p>
```

For every new piece of text, including server error messages, add the Amharic line to `i18n/am.js`.
If you forget, it simply shows in English. If you change an English sentence, change its key too.

## 10. Things that will surprise you

- **The migration is one file that is re-run every time.** `CREATE TABLE IF NOT EXISTS` will not add a column
  to a table that already exists. Add an `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` line.
- **`index.css` sets `button { font: inherit }`,** which beats Tailwind text-size classes on a `<button>`.
  Put the text classes on a `<span>` inside it.
- **Unused code:** the `/admin` routes inside `appointmentRoutes.js` and `serviceRoutes.js`,
  `validationMiddleware.js`, and the template styles in `App.css`. Use the `admin*Routes.js` files.
- **The server's timezone is the shop's timezone.** It is `Africa/Addis_Ababa` unless the `TZ` variable says otherwise.
- **Every new table needs `ENABLE ROW LEVEL SECURITY`** in the migration, or Supabase exposes it to the internet. See `DEPLOY_SUPABASE.md`.
- **Price is not saved on a booking,** so changing a price also changes what old bookings show.
- **The dashboard reloads appointments every 15 seconds,** and so does the customer's appointment page.

## 11. How to contribute

**This folder is not a Git repository yet.** Before changing code, ask the owner whether there is one.
If not, create it, so every change can be reviewed and undone:

```bash
git init
git add .
git status        # check that no .env file is listed
git commit -m "Initial commit"
```

Adding a feature usually goes in this order:

1. Table change in the migration, if needed.
2. SQL in `models/`.
3. Rules in `services/`, then the `controllers/` and `routes/` files. Admin routes need `requireAuth`.
4. The page or component, using `api.js`.
5. Amharic text in `i18n/am.js`.

**Checks.** There are no automated tests. Run these:

```bash
cd frontend
npm run build     # must succeed
npm run lint      # shows some old warnings; add no new ones
```

Then try it by hand on a **test database**, never on real bookings:

1. Book as a customer, once with a suggested time and once with a custom time.
2. Approve one request and reject another.
3. Look up both phone numbers and check the numbers match the admin page.
4. Switch to Amharic and look for English left over.
5. Narrow the window to phone width.

## 12. Known gaps (good first tasks)

| Task | Why it matters |
|---|---|
| Protect phone lookup | Anyone who knows a number can see that customer's booking history |
| Limit login attempts and booking requests | Nothing stops password guessing or spam |
| Return to login when the admin token expires | Today the dashboard just shows an error |
| Add automated tests for the booking rules | Every change is checked by hand now |
| Only allow sensible status changes | Any status can become any other |
| Change the development admin password before going live | It is written in the code |

## 13. The other copy

There is a sibling project, `../barber_shop_accounts`, where customers **sign up and log in** with a phone number
and password, and the admin has a **Customers** tab. It has its own database (`barbershop_accounts`) and ports
(website 5174, API 5001). The two folders do not share code: a fix in one must be copied to the other if both need it.
