# Barbershop Appointment Booking System — Technical Learning Guide

This guide explains how the project works technically. It is based on the source code currently in this workspace. It distinguishes implemented functionality from features that are described in the original requirements but are not yet fully implemented in the UI or backend.

---

# Chapter 1: Understanding the Project

## 1.1 What problem does this application solve?

A barbershop usually needs to answer several questions:

- Which services can customers book?
- When is the shop open?
- Which appointment times are already taken?
- Is a customer still pending, approved, rejected, completed, or cancelled?
- Can the shop owner update services and business hours?

Without an application, these tasks may depend on phone calls, notebooks, or messages. This project provides an online system where customers can submit appointments and the administrator can manage them.

The system has no customer accounts. Customers use their name and phone number when booking and use the phone number to find their latest appointment.

## 1.2 Customer perspective

A customer can:

1. Open the home page.
2. View barbershop services.
3. Select a service.
4. Choose an appointment date.
5. Select an available time.
6. Enter a name and phone number.
7. Submit the appointment request.
8. View the confirmation and booking reference.
9. Track the latest appointment by phone number.

The frontend does not decide that an appointment is truly available. It asks the backend for the available time slots. The backend independently validates the same request again before saving it.

## 1.3 Administrator perspective

The administrator:

1. Opens `/admin/login`.
2. Signs in with a username and password.
3. Receives a JWT from the backend.
4. Stores the JWT in the browser's local storage.
5. Opens the protected dashboard.
6. Views appointment statistics and appointment details.
7. Changes an appointment status.
8. Views services.
9. Views and updates business hours.

The administrator login page and dashboard are implemented. The dashboard currently provides service viewing rather than a complete frontend create/update/deactivate service form. The backend supports create, update, deactivate, and business-hours operations.

## 1.4 Complete application workflow

```mermaid
flowchart LR
    Customer[Customer Browser] -->|HTTP request| Frontend[React Frontend]
    Frontend -->|Axios REST request| API[Express API]
    API -->|SQL| Database[(PostgreSQL)]
    Database -->|Rows| API
    API -->|JSON| Frontend
    Frontend -->|UI update| Customer

    Admin[Administrator Browser] -->|Login and JWT| Frontend
    Frontend -->|Bearer token| API
```

## 1.5 Implemented versus planned behavior

Implemented in the current code:

- Public home, services, booking, confirmation, and tracking pages
- Phone-number tracking for the latest matching appointment
- Public service retrieval
- Availability calculation
- Appointment creation
- PostgreSQL overlap protection
- Administrator JWT login
- Protected appointment, service, and business-hours routes
- Appointment status updates
- Administrator dashboard statistics
- Customer name and phone display in the appointment table
- Customer detail panel
- Business-hours reading and updating

Not implemented as complete UI workflows:

- A complete administrator frontend form for creating, editing, and deactivating services
- Customer account registration
- Email or SMS notifications
- Full valid-status-transition restrictions
- Full production deployment configuration
- Automated test suite

The backend does contain service create, update, and deactivate operations. They are available through protected API routes.

---

# Chapter 2: System Architecture

## 2.1 Overall architecture

The project uses a separated two-part architecture:

```text
Browser
  |
  | React components and React Router
  v
React frontend
  |
  | Axios HTTP requests
  v
Express REST API
  |
  | SQL through pg connection pool
  v
PostgreSQL database
```

The frontend and backend are separate processes:

- Frontend development server: `http://localhost:5173`
- Backend API server: `http://localhost:5000`

The frontend is responsible for presentation and browser interactions. The backend is responsible for business rules and database access.

## 2.2 Technology responsibilities

### React

React creates the interface and maintains temporary browser state. Examples include:

- The selected service
- The selected date
- The selected time
- Customer name and phone
- Administrator JWT state
- The selected appointment in the details panel

### Tailwind CSS

Tailwind provides utility classes such as `flex`, `grid`, `p-4`, and `text-sm`. It is used to create the layout and visual design.

### Axios

Axios sends HTTP requests to the Express API and reads JSON responses.

The shared Axios instance is in `frontend/src/services/api.js`.

### React Router

React Router changes which page is shown without requiring a full page reload.

### Express

Express receives HTTP requests, identifies the correct route, runs middleware, calls controllers, and sends a JSON response.

### PostgreSQL

PostgreSQL stores permanent application data.

### pg

The `pg` package creates a connection pool and runs parameterized SQL queries.

The project does not use an ORM.

## 2.3 Complete request-response flow

```mermaid
sequenceDiagram
    participant U as Customer
    participant R as React Page
    participant A as Axios
    participant E as Express Route
    participant C as Controller
    participant S as Service
    participant M as Model
    participant D as PostgreSQL

    U->>R: Select service and date
    R->>A: GET /api/appointments/availability
    A->>E: HTTP GET
    E->>C: getAvailability
    C->>S: getAvailability(serviceId, date)
    S->>M: Find service
    M->>D: SELECT service
    D-->>M: Service data
    S->>M: Find business hours
    M->>D: SELECT business hours
    D-->>M: Business-hours data
    S->>M: Find blocking appointments
    M->>D: SELECT PENDING and APPROVED appointments
    D-->>M: Appointment rows
    S-->>C: Available slots
    C-->>E: JSON response
    E-->>A: HTTP 200 JSON
    A-->>R: availableSlots
    R-->>U: Render time buttons
```

## 2.4 Why the frontend and backend are separate

They serve different purposes:

- A frontend can be changed, refreshed, or bypassed by a malicious user.
- A backend must independently enforce security and business rules.
- A database must protect data even if two API requests arrive at the same time.

For example, the React booking page checks whether a time is selected. The backend separately verifies that the time exists in the available-slot calculation and repeats conflict checks before insertion.

---

# Chapter 3: Frontend Architecture

## 3.1 Frontend folder structure

```text
frontend/src/
├── App.jsx             # Main router configuration
├── main.jsx            # React application entry point
├── index.css           # Tailwind and global styles
├── assets/             # Images
├── components/
│   ├── Layout.jsx
│   └── ProtectedRoute.jsx
├── context/
│   └── AdminContext.jsx
├── pages/
│   ├── HomePage.jsx
│   ├── ServicesPage.jsx
│   ├── BookingPage.jsx
│   ├── ConfirmationPage.jsx
│   ├── TrackingPage.jsx
│   ├── AdminLoginPage.jsx
│   └── AdminDashboard.jsx
└── services/
    └── api.js
```

## 3.2 Components

A React component is a reusable piece of UI.

`Layout.jsx` provides:

- The header
- Navigation links
- The page outlet
- The footer

`ProtectedRoute.jsx` checks whether an administrator token exists:

```jsx
return token
  ? children
  : <Navigate to="/admin/login" replace />
```

This protects the administrator dashboard in the React router. The backend must also protect the API route, because frontend route protection can be bypassed.

## 3.3 Pages

Each page is responsible for one main user goal:

- `HomePage.jsx`: introduction and featured services
- `ServicesPage.jsx`: complete service list
- `BookingPage.jsx`: service, date, time, and customer form
- `ConfirmationPage.jsx`: booking response
- `TrackingPage.jsx`: lookup by phone
- `AdminLoginPage.jsx`: administrator login
- `AdminDashboard.jsx`: statistics and management interfaces

## 3.4 React state

React state represents values that change while the interface is visible.

In `BookingPage.jsx`, examples include:

```jsx
const [serviceId, setServiceId] = useState('')
const [date, setDate] = useState('')
const [slots, setSlots] = useState([])
const [startTime, setStartTime] = useState('')
const [customerName, setCustomerName] = useState('')
const [customerPhone, setCustomerPhone] = useState('')
```

When `setServiceId`, `setDate`, or another state setter is called, React updates the component and redraws the relevant UI.

## 3.5 React Router

`App.jsx` maps URLs to pages:

```jsx
<Route index element={<HomePage />} />
<Route path="services" element={<ServicesPage />} />
<Route path="book" element={<BookingPage />} />
<Route path="confirmation" element={<ConfirmationPage />} />
<Route path="track" element={<TrackingPage />} />
<Route path="admin/login" element={<AdminLoginPage />} />
<Route path="admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
```

For example:

- `/services` displays `ServicesPage`
- `/book` displays `BookingPage`
- `/admin` displays `AdminDashboard` only when an administrator token exists

## 3.6 Axios API communication

The Axios instance is defined in `frontend/src/services/api.js`:

```js
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
})
```

Axios examples:

```js
api.get('/services')
api.get('/appointments/availability', {
  params: { serviceId, date }
})
api.post('/appointments', {
  serviceId,
  appointmentDate: date,
  startTime,
  customerName,
  customerPhone
})
```

The request interceptor automatically reads `admin_token` from local storage and adds:

```text
Authorization: Bearer <JWT>
```

## 3.7 Frontend administrator authentication

The `AdminContext` stores the JWT and administrator object in React context.

On login:

1. `AdminLoginPage.jsx` calls `/api/admin/login`.
2. The backend validates credentials.
3. The backend returns a JWT.
4. `login()` stores the JWT in local storage.
5. React router redirects to `/admin`.

On logout:

1. `logout()` removes `admin_token` from local storage.
2. The React token state becomes `null`.
3. `ProtectedRoute` redirects to `/admin/login`.

This implementation removes browser access, but the server-side JWT verification is the real security boundary.

## 3.8 Customer booking example

```mermaid
sequenceDiagram
    participant C as Customer
    participant B as BookingPage
    participant API as Express API

    C->>B: Select service
    C->>B: Select date
    B->>API: GET availability
    API-->>B: available slots
    B-->>C: Show time buttons
    C->>B: Select time and enter name and phone
    C->>B: Submit form
    B->>API: POST appointment JSON
    API-->>B: Created appointment or error
    B-->>C: Navigate to confirmation
```

Example frontend POST body:

```json
{
  "serviceId": "f418dfb7-f4d9-4955-b72c-09afe810f722",
  "appointmentDate": "2026-12-09",
  "startTime": "09:30",
  "customerName": "Alex Customer",
  "customerPhone": "555-0100"
}
```

---

# Chapter 4: Backend Architecture

## 4.1 Layered request flow

```text
HTTP Request
    ↓
Route
    ↓
Middleware if required
    ↓
Controller
    ↓
Service for business rules
    ↓
Model
    ↓
PostgreSQL
```

The response travels back through the same layers.

## 4.2 Routes

Routes match HTTP methods and URLs. They decide which controller function handles a request.

Example:

```js
router.post('/', createAppointment)
router.get('/track/:phone', trackAppointment)
router.patch('/admin/:id/status', requireAuth, updateStatus)
```

Routes do not normally perform booking calculations or SQL queries.

## 4.3 Controllers

Controllers handle HTTP input and output.

They:

- Read request parameters or JSON body fields
- Perform basic request validation
- Call services or models
- Send HTTP status codes and JSON
- Forward unexpected errors to centralized error middleware

Example from `appointmentController.js`:

```js
async function getAvailability(request, response, next) {
  try {
    const { serviceId, date } = request.query
    const slots = await appointmentService.getAvailability(serviceId, date)
    response.json({ date, serviceId, availableSlots: slots })
  } catch (error) {
    next(error)
  }
}
```

## 4.4 Services

Services contain business logic that is more complex than simple database access.

`appointmentService.js` calculates availability and validates booking input.

It:

- Checks whether the service exists and is active
- Finds business hours for the requested weekday
- Converts time strings to minutes
- Generates 30-minute candidate starts
- Removes starts blocked by existing appointments
- Removes starts already in the past
- Recalculates the end time using service duration

## 4.5 Models

Models contain SQL operations.

For example:

```js
async function findBlockingAppointments(serviceId, date) {
  const result = await pool.query(`
    SELECT id, start_time, end_time, status
    FROM appointments
    WHERE service_id = $1
      AND appointment_date = $2
      AND status IN ('PENDING', 'APPROVED')
  `, [serviceId, date])
  return result.rows
}
```

Models should not decide whether a slot is available. They retrieve or change database records.

## 4.6 Middleware

Middleware is code that runs during the request pipeline.

The project uses middleware for:

- JSON parsing
- CORS
- JWT authentication
- 404 handling
- Centralized error handling

`requireAuth` extracts the JWT and verifies it:

```js
const token = authorization.slice(7)
request.admin = jwt.verify(token, process.env.JWT_SECRET)
```

If verification fails, the server returns `401 Unauthorized`.

## 4.7 Configuration

`backend/src/config/database.js` creates a PostgreSQL connection pool:

```js
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})
```

A pool reuses database connections instead of opening and closing a full connection for every query.

## 4.8 Utilities

`generateBookingReference.js` creates a random reference such as:

```text
BS-58070663FC
```

It combines a fixed prefix with random hexadecimal characters.

## 4.9 Practical booking example

```mermaid
flowchart TD
    A[POST /api/appointments] --> B[appointmentController.createAppointment]
    B --> C[appointmentService.createBooking]
    C --> D[Find active service]
    D --> E[Calculate availability]
    E --> F{Is selected slot available?}
    F -->|No| G[Return 409 error]
    F -->|Yes| H[appointmentModel.createAppointment]
    H --> I[BEGIN transaction]
    I --> J[Advisory lock]
    J --> K[Repeat overlap check]
    K --> L[INSERT appointment]
    L --> M[COMMIT]
    M --> N[Return appointment]
    N --> O[Find appointment with service details]
    O --> P[Return 201 JSON]
```

A booking controller first delegates to the service. The service finds the active service and recalculates availability. The model starts a transaction, acquires a lock, repeats an overlap check, inserts the appointment, and commits.

If a conflict occurs, the transaction is rolled back and a `409 Conflict` response is sent.

---

# Chapter 5: Database Design

## 5.1 ER diagram

```mermaid
erDiagram
    ADMINS {
        uuid id PK
        varchar name
        varchar username UK
        text password_hash
        timestamptz created_at
    }

    SERVICES {
        uuid id PK
        varchar name UK
        text description
        numeric price
        integer duration_minutes
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    APPOINTMENTS {
        uuid id PK
        varchar customer_name
        varchar customer_phone
        uuid service_id FK
        date appointment_date
        time start_time
        time end_time
        appointment_status status
        varchar booking_reference UK
        timestamptz created_at
        timestamptz updated_at
    }

    BUSINESS_HOURS {
        uuid id PK
        smallint day_of_week UK
        time opening_time
        time closing_time
        boolean is_closed
    }

    SERVICES ||--o{ APPOINTMENTS : has
```

## 5.2 Admins table

`admins` stores administrator credentials.

Important columns:

- `id`: internal UUID primary key
- `name`: display name
- `username`: unique login name
- `password_hash`: BCrypt hash, never the plain password
- `created_at`: account creation timestamp

## 5.3 Services table

`services` stores each type of appointment offered.

Important columns:

- `name`: unique service name
- `description`: explanation shown on the frontend
- `price`: monetary value with two decimal places
- `duration_minutes`: length used to calculate end time
- `is_active`: whether customers may book the service

The system uses soft deactivation instead of deleting a service with existing appointments. `DELETE /api/admin/services/:id` sets `is_active` to `FALSE`.

## 5.4 Appointments table

`appointments` is the central booking table.

Important columns:

- `customer_name`
- `customer_phone`
- `service_id`: foreign key to `services`
- `appointment_date`: calendar date
- `start_time`: beginning of the appointment
- `end_time`: beginning plus service duration
- `status`: one of five appointment statuses
- `booking_reference`: unique reference printed or returned after booking

The table includes a check constraint:

```sql
CONSTRAINT valid_appointment_time CHECK (start_time < end_time)
```

This rejects a row whose start time is not before its end time.

## 5.5 Business_Hours table

One row represents one weekday.

- `0` is Sunday
- `1` is Monday
- `6` is Saturday

The table prevents duplicate weekdays using `UNIQUE (day_of_week)`.

The valid-business-hours constraint requires opening and closing times for an open day:

```sql
is_closed
OR (
  opening_time IS NOT NULL
  AND closing_time IS NOT NULL
  AND opening_time < closing_time
)
```

## 5.6 Primary keys and foreign keys

A primary key uniquely identifies a row.

A foreign key declares a relationship to another table.

In `appointments`:

```sql
service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT
```

This means:

- Every appointment must refer to an existing service.
- A service cannot be deleted if appointments refer to it.
- The application deactivates the service instead.

## 5.7 Important SQL queries

Find active services:

```sql
SELECT * FROM services
WHERE is_active = TRUE
ORDER BY name;
```

Find PENDING or APPROVED appointments for a service and date:

```sql
SELECT id, start_time, end_time, status
FROM appointments
WHERE service_id = $1
  AND appointment_date = $2
  AND status IN ('PENDING', 'APPROVED');
```

Find an appointment for tracking:

```sql
SELECT a.*, s.name AS service_name
FROM appointments a
JOIN services s ON s.id = a.service_id
WHERE btrim(a.customer_phone) = btrim($1)
ORDER BY a.appointment_date DESC,
         a.start_time DESC,
         a.created_at DESC
LIMIT 1;
```

Parameterized values such as `$1` prevent SQL injection and are filled securely by `pg`.

---

# Chapter 6: Appointment Booking Logic

## 6.1 Selecting a service

When `BookingPage.jsx` loads, it calls:

```js
api.get('/services')
```

The backend returns only active services. The customer can also arrive using a service query parameter:

```text
/book?service=<service-id>
```

## 6.2 Calculating availability

For a requested date, the backend:

1. Loads the active service.
2. Gets the service duration.
3. Determines the weekday.
4. Loads business hours for that weekday.
5. Loads blocking appointments.
6. Generates candidate starts every 30 minutes.
7. Removes overlapping or past candidates.

Example:

- Opening: 09:00
- Closing: 18:00
- Classic haircut: 30 minutes

The candidate starts begin at:

```text
09:00, 09:30, 10:00, 10:30, ...
```

For a 30-minute service, a 09:00 appointment ends at 09:30.

For a 45-minute service, it ends at 09:45.

## 6.3 Service duration example

Suppose the Haircut & Beard service lasts 45 minutes.

If a customer chooses 11:00:

```text
start_time = 11:00
end_time   = 11:45
```

The backend calculates this in `appointmentService.js` using `duration_minutes`.

## 6.4 Business hours

The backend converts the requested date to a JavaScript weekday:

```js
const dayOfWeek = targetDate.getUTCDay()
```

It then loads the matching row from `business_hours`.

If `is_closed` is `TRUE`, no slots are returned.

If open, the opening and closing times define the boundaries.

## 6.5 Overlap detection

Two intervals overlap when:

```text
newStart < existingEnd
AND
newEnd > existingStart
```

Example:

```text
Existing: 10:00–10:30
New:      10:15–10:45
```

They overlap, so the new appointment is rejected.

The project checks overlap in two places:

1. Availability calculation
2. The transaction immediately before insertion

## 6.6 Which statuses block time?

Blocking statuses:

- `PENDING`
- `APPROVED`

Non-blocking statuses:

- `REJECTED`
- `CANCELLED`
- `COMPLETED`

A completed appointment does not block future availability, even though it happened in the past.

## 6.7 Database trigger protection

The migration creates a PostgreSQL trigger that runs before appointment insert or update.

The trigger also checks:

```sql
NEW.start_time < existing.end_time
AND NEW.end_time > existing.start_time
```

If overlap is found, PostgreSQL raises a conflict error.

This provides protection even outside the application service layer.

## 6.8 Database transactions

A transaction groups SQL operations so they behave as one unit.

In `createAppointment`:

```js
await client.query('BEGIN')
// lock and conflict check
// insert
await client.query('COMMIT')
```

If an error occurs:

```js
await client.query('ROLLBACK')
```

The rollback means the insert is not saved.

## 6.9 PostgreSQL advisory locks

The model uses:

```sql
SELECT pg_advisory_xact_lock(
  hashtextextended($1 || $2, 0)
)
```

An advisory lock coordinates transactions for a service and date combination.

Two simultaneous requests for the same service and date receive the same lock key. The second request waits for the first transaction to finish, then repeats the conflict check.

This helps prevent simultaneous double booking.

## 6.10 Simple concurrent booking example

```text
Request A: Classic Haircut, 2026-12-09, 09:00
Request B: Classic Haircut, 2026-12-09, 09:00
```

Both requests begin together.

Request A acquires the lock, finds no conflict, inserts, and commits.

Request B then acquires the lock, repeats the conflict check, finds Request A, and returns `409 Conflict`.

---

# Chapter 7: Authentication and Security

## 7.1 Bcrypt password hashing

The project seeds an administrator password hash using bcrypt:

```js
const passwordHash = await bcrypt.hash('Admin123!', 12)
```

Bcrypt:

- Converts the plain password into a salted, one-way hash
- Makes the original password difficult to recover
- Compares passwords safely during login

The login controller uses:

```js
await bcrypt.compare(password, admin.password_hash)
```

It is not stored in plain text.

## 7.2 JWT

If login succeeds, the backend creates a JWT:

```js
jwt.sign(
  { sub: admin.id, username: admin.username },
  process.env.JWT_SECRET,
  { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
)
```

A JWT contains a payload and a signature. The signature proves that the server issued the token and that it was not changed.

The frontend stores it in:

```text
localStorage.admin_token
```

## 7.3 Authentication middleware

Administrative routes use `requireAuth`.

A request must contain:

```text
Authorization: Bearer <token>
```

The middleware:

1. Reads the authorization header.
2. Verifies the Bearer prefix.
3. Extracts the token.
4. Verifies the token signature and expiration.
5. Adds the admin payload to `request.admin`.
6. Calls `next()` if valid.

Missing or invalid tokens return `401 Unauthorized`.

## 7.4 Protected routes

Examples:

```js
router.get('/admin/appointments', requireAuth, listAppointments)
router.patch('/admin/appointments/:id/status', requireAuth, updateStatus)
router.put('/admin/business-hours', requireAuth, updateBusinessHours)
```

The Axios interceptor automatically sends the saved token:

```js
config.headers.Authorization = `Bearer ${token}`
```

## 7.5 Frontend route protection

`ProtectedRoute.jsx` prevents normal navigation to `/admin` when no browser token exists.

This is useful for navigation, but it is not sufficient by itself. The backend middleware protects the API operations.

## 7.6 Parameterized SQL

Parameterized queries separate SQL structure from values:

```js
pool.query(
  'SELECT * FROM services WHERE id = $1',
  [id]
)
```

In this project:

- `$1` represents the first value.
- `$2` represents the second value.
- `pg` escapes or binds values safely.

It prevents user input from becoming executable SQL syntax.

## 7.7 CORS

CORS is configured in `backend/src/app.js`:

```js
origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173'
```

This tells the browser which frontend origin may call the API.

## 7.8 Environment variables

Sensitive values are stored outside source code:

- Database URL
- JWT secret
- Frontend origin
- Port

Frontend variables use the `VITE_` prefix.

---

# Chapter 8: REST API

The base URL is:

```text
http://localhost:5000/api
```

## 8.1 Health check

### Method and URL

```text
GET /api/health
```

### Purpose

Confirms that Express is running.

### Example response

```json
{
  "status": "ok"
}
```

## 8.2 List active services

### Method and URL

```text
GET /api/services
```

### Purpose

Returns active services.

### Parameters

No parameters.

### Example response

```json
[
  {
    "id": "f418dfb7-f4d9-4955-b72c-09afe810f722",
    "name": "Classic Haircut",
    "description": "A tailored haircut with a clean finish.",
    "price": "25.00",
    "duration_minutes": 30,
    "is_active": true
  }
]
```

## 8.3 Get availability

### Method and URL

```text
GET /api/appointments/availability?serviceId=<UUID>&date=YYYY-MM-DD
```

### Parameters

- `serviceId`: service UUID
- `date`: appointment date

### Example response

```json
{
  "date": "2026-12-09",
  "serviceId": "f418dfb7-f4d9-4955-b72c-09afe810f722",
  "availableSlots": [
    {
      "start_time": "09:00:00",
      "end_time": "09:30:00"
    }
  ]
}
```

### Possible errors

- `400` missing or invalid parameters
- `404` inactive or missing service
- `500` database or server error

## 8.4 Create appointment

### Method and URL

```text
POST /api/appointments
```

### Request body

```json
{
  "serviceId": "f418dfb7-f4d9-4955-b72c-09afe810f722",
  "appointmentDate": "2026-12-09",
  "startTime": "09:30",
  "customerName": "Alex Customer",
  "customerPhone": "555-0100"
}
```

### Response

```json
{
  "id": "appointment-uuid",
  "customer_name": "Alex Customer",
  "customer_phone": "555-0100",
  "appointment_date": "2026-12-09",
  "start_time": "09:30:00",
  "end_time": "10:00:00",
  "status": "PENDING",
  "booking_reference": "BS-ABCDEF1234",
  "service_name": "Classic Haircut"
}
```

### Possible errors

- `400` missing fields
- `404` inactive service
- `409` unavailable or overlapping slot
- `500` database error

## 8.5 Track appointment by phone

### Method and URL

```text
GET /api/appointments/track/:phone
```

### Example

```text
GET /api/appointments/track/555-0100
```

### Purpose

Returns the latest matching appointment for a phone number.

### Example response

```json
{
  "customer_name": "Alex Customer",
  "customer_phone": "555-0100",
  "appointment_date": "2026-12-09",
  "start_time": "09:30:00",
  "status": "PENDING",
  "booking_reference": "BS-ABCDEF1234",
  "service_name": "Classic Haircut"
}
```

### Possible errors

- `404` no appointment found
- `500` database error

## 8.6 Administrator login

### Method and URL

```text
POST /api/admin/login
```

### Request body

```json
{
  "username": "admin",
  "password": "Admin123!"
}
```

### Example response

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9.example-token",
  "admin": {
    "id": "admin-uuid",
    "name": "Shop Administrator",
    "username": "admin"
  }
}
```

### Possible errors

- `400` username or password missing
- `401` invalid credentials

## 8.7 Administrator logout

### Method and URL

```text
POST /api/admin/logout
```

The current implementation is a frontend logout plus a backend success response. It does not maintain a server-side token blacklist.

## 8.8 List all appointments

### Method and URL

```text
GET /api/admin/appointments
```

### Authorization

Bearer JWT required.

### Response

An array of appointments, sorted newest date and start time first.

## 8.9 Get one appointment

### Method and URL

```text
GET /api/admin/appointments/:id
```

### Authorization

Bearer JWT required.

### Possible errors

- `404` appointment not found
- `401` missing or invalid token

## 8.10 Update appointment status

### Method and URL

```text
PATCH /api/admin/appointments/:id/status
```

### Authorization

Bearer JWT required.

### Request body

```json
{
  "status": "APPROVED"
}
```

Allowed values are:

- `PENDING`
- `APPROVED`
- `REJECTED`
- `COMPLETED`
- `CANCELLED`

The current controller validates against this list but does not enforce a complete state-transition graph. For example, it does not restrict every possible current-to-next status combination.

## 8.11 Create service

### Method and URL

```text
POST /api/admin/services
```

### Authorization

Bearer JWT required.

### Request body

```json
{
  "name": "Fade Haircut",
  "description": "A detailed modern fade.",
  "price": 30,
  "duration_minutes": 40,
  "is_active": true
}
```

## 8.12 Update service

### Method and URL

```text
PUT /api/admin/services/:id
```

### Authorization

Bearer JWT required.

### Request body

```json
{
  "name": "Fade Haircut",
  "description": "Updated description",
  "price": 32,
  "duration_minutes": 40,
  "is_active": true
}
```

## 8.13 Deactivate service

### Method and URL

```text
DELETE /api/admin/services/:id
```

### Authorization

Bearer JWT required.

### Behavior

It sets `is_active = FALSE`; it does not physically remove the service.

## 8.14 Business hours

### List

```text
GET /api/admin/business-hours
```

Bearer JWT required.

### Update

```text
PUT /api/admin/business-hours
```

Bearer JWT required.

The request body must contain seven entries, one for each `day_of_week` from 0 through 6:

```json
[
  { "day_of_week": 0, "opening_time": null, "closing_time": null, "is_closed": true },
  { "day_of_week": 1, "opening_time": "09:00", "closing_time": "18:00", "is_closed": false }
]
```

The controller requires exactly seven entries and a unique day number.

---

# Chapter 9: Important Programming Concepts

## 9.1 MVC architecture

MVC separates:

- Models: data access
- Views: UI pages in React
- Controllers: request handling

The backend folder uses controllers, models, services, routes, and middleware. The frontend is separate and acts as the client-side view layer.

## 9.2 REST APIs

REST uses HTTP methods to express operations:

- `GET`: retrieve
- `POST`: create
- `PUT`: replace or update
- `PATCH`: partially update
- `DELETE`: deactivate or remove

## 9.3 JSON

JSON is a text format for structured data.

Example:

```json
{
  "status": "PENDING",
  "customerPhone": "555-0100"
}
```

Express converts JavaScript objects into JSON responses.

## 9.4 Async and await

The project uses asynchronous database operations:

```js
const result = await pool.query(sql, values)
```

`await` pauses that async function until the database operation completes. It does not stop the rest of the Node.js server.

A Promise represents an operation that finishes later.

## 9.5 Middleware

Middleware sits between an incoming request and a final route response.

Examples:

- `express.json()` parses JSON
- `cors()` validates the origin
- `requireAuth()` checks JWT
- `errorHandler()` formats errors

## 9.6 HTTP status codes

Important project examples:

- `200`: successful retrieval or update
- `201`: appointment or service created
- `400`: invalid request
- `401`: authentication required or failed
- `404`: requested record or route not found
- `409`: overlapping appointment or duplicate conflict
- `500`: unexpected server error

## 9.7 Environment variables

An environment variable is configuration outside source code.

The backend reads values like:

```js
process.env.DATABASE_URL
process.env.JWT_SECRET
process.env.CLIENT_ORIGIN
```

The frontend reads:

```js
import.meta.env.VITE_API_URL
```

## 9.8 Database connection pools

A connection pool keeps reusable PostgreSQL connections available.

Without a pool, opening a network connection for every database operation would be inefficient.

The pool is imported by each model through:

```js
const pool = require('../config/database')
```

## 9.9 CRUD operations

CRUD means:

- Create
- Read
- Update
- Deactivate or delete

Examples:

- Create appointment: `INSERT`
- Read services: `SELECT`
- Update status: `UPDATE`
- Deactivate service: `UPDATE is_active = FALSE`

## 9.10 Transactions

A transaction starts with `BEGIN`, completes with `COMMIT`, or cancels with `ROLLBACK`.

The project uses transactions for:

- Appointment creation
- Bulk business-hours updates

## 9.11 Error forwarding

Controllers call `next(error)` instead of sending every error themselves.

The centralized error middleware decides the final status and message:

```js
function errorHandler(error, request, response, next) {
  const statusCode = error.statusCode || 500
  response.status(statusCode).json({
    message: statusCode === 500
      ? 'Internal server error'
      : error.message,
  })
}
```

---

# Chapter 10: Complete Application Walkthrough

## 10.1 Scenario one: Customer successfully books an appointment

### Frontend

1. The customer opens `/services` or `/book`.
2. `BookingPage.jsx` loads active services.
3. The customer selects a service and date.
4. The page sends a GET availability request.
5. The backend returns available time slots.
6. React renders each slot as a button.
7. The customer enters name and phone.
8. The form sends a POST appointment request.

### Backend

1. `appointmentRoutes.js` sends the request to `createAppointment`.
2. The controller calls `appointmentService.createBooking`.
3. The service loads the service and its duration.
4. It recalculates availability.
5. The service confirms the requested start time is valid.
6. `appointmentModel.createAppointment` starts a transaction.
7. It acquires an advisory lock.
8. It repeats an overlap query.
9. It inserts a PENDING appointment.
10. It commits the transaction.
11. The controller loads the created appointment with service details.
12. The API returns `201` and the appointment JSON.

### Database

A new row is added to `appointments`.

Example values:

```text
customer_name = Alex Customer
customer_phone = 555-0100
status = PENDING
booking_reference = BS-ABCDEF1234
```

The trigger also verifies the overlap rule.

## 10.2 Scenario two: Administrator approves an appointment

### Frontend

1. Administrator logs in.
2. React stores the JWT and redirects to `/admin`.
3. `AdminDashboard.jsx` sends protected API requests.
4. The Appointments tab displays all appointments and customer details.
5. The administrator selects `APPROVED` in the status dropdown.
6. The dashboard sends `PATCH /api/admin/appointments/:id/status`.

### Backend

1. `requireAuth` verifies the Bearer JWT.
2. `updateStatus` validates the status string.
3. `appointmentModel.updateAppointmentStatus` runs:

```sql
UPDATE appointments
SET status = $1, updated_at = NOW()
WHERE id = $2
RETURNING *;
```

4. The API returns the updated row.

### Database

The appointment status changes from `PENDING` to `APPROVED`.

It remains a blocking appointment because both `PENDING` and `APPROVED` are treated as unavailable time by the availability queries.

## 10.3 Scenario three: Customer checks status by phone

### Frontend

1. The customer opens `/track`.
2. The page asks for a phone number.
3. The customer submits the number.
4. React calls:

```text
GET /api/appointments/track/<phone>
```

5. A result or error message is rendered.

### Backend

1. The controller reads `request.params.phone`.
2. The model searches appointments with that phone number.
3. The model joins `services` to add the service name.
4. The latest appointment is ordered by date, start time, and creation time.
5. The API returns the appointment or `404`.

### Database

The phone lookup uses:

```sql
WHERE btrim(a.customer_phone) = btrim($1)
ORDER BY a.appointment_date DESC,
         a.start_time DESC,
         a.created_at DESC
LIMIT 1;
```

This means the customer sees their latest matching appointment, not every appointment with that phone number.

---

# Chapter 11: Testing and Debugging

## 11.1 Test APIs with Postman

Use these examples:

### Health

```text
GET http://localhost:5000/api/health
```

### Services

```text
GET http://localhost:5000/api/services
```

### Availability

```text
GET http://localhost:5000/api/appointments/availability?serviceId=<UUID>&date=2026-12-09
```

### Administrator login

```text
POST http://localhost:5000/api/admin/login
Content-Type: application/json

{
  "username": "admin",
  "password": "Admin123!"
}
```

Copy the returned token.

### Protected request

```text
GET http://localhost:5000/api/admin/appointments
Authorization: Bearer <token>
```

## 11.2 Identify frontend errors

Check:

1. Browser Developer Tools console
2. Network tab
3. React page state
4. API response status
5. CORS errors
6. Missing or expired JWT

Common browser problem:

```text
localhost:5173
```

must match `CLIENT_ORIGIN` in `backend/.env`.

## 11.3 Identify backend errors

Check the terminal running:

```bash
cd backend
npm start
```

A `500` response usually indicates a database or unhandled server exception. Development mode logs the original error.

A `401` indicates an authentication problem.

A `409` indicates a conflict or overlap.

## 11.4 Debug database problems

Check the database:

```bash
PGPASSWORD=54321 psql -h localhost -U postgres -d barbershop
```

Useful checks:

```sql
SELECT * FROM services;
SELECT * FROM appointments;
SELECT * FROM business_hours;
SELECT * FROM admins;
```

If a table is missing, rerun:

```bash
npm run migrate
```

If seed data is missing:

```bash
npm run seed
```

## 11.5 Test appointment conflicts

1. Get active service ID.
2. Choose an open date.
3. Get an available slot.
4. Create the first appointment.
5. Submit the same service, date, and time again.
6. Expect `409 Conflict`.

The system should also reject a partially overlapping interval.

Example:

```text
Existing: 09:00–09:30
Second:   09:15–09:45
```

The second booking should fail.

## 11.6 Test status changes

1. Log in as administrator.
2. Get appointments.
3. Change `PENDING` to `APPROVED`.
4. Confirm availability still blocks it.
5. Change the appointment to `CANCELLED` or `REJECTED`.
6. Confirm the time becomes available again for future booking.

## 11.7 Test business-hours behavior

Test:

- Closed day
- Opening time boundary
- Closing time boundary
- Appointment that would finish after closing
- Sunday if the seed has `is_closed = TRUE`

---

# Chapter 12: Development Roadmap

## 12.1 Recommended understanding order

1. Start with `README.md` and `PROJECT_GUIDE.md`.
2. Study `frontend/src/App.jsx` and React Router.
3. Study public pages:
   - `HomePage.jsx`
   - `ServicesPage.jsx`
   - `BookingPage.jsx`
   - `TrackingPage.jsx`
4. Study `frontend/src/services/api.js`.
5. Study `backend/src/app.js`.
6. Study route files.
7. Study controllers.
8. Study `appointmentService.js`.
9. Study models and SQL.
10. Study the migration and trigger.
11. Study authentication middleware and JWT login.
12. Test public APIs with Postman.
13. Test protected APIs with a JWT.
14. Test the complete browser workflow.

## 12.2 Recommended development order

To extend the project safely:

1. Add automated migrations and database tests.
2. Improve status-transition rules.
3. Add complete service management UI.
4. Add appointment search and filtering.
5. Add stronger customer phone validation.
6. Add backend input validation middleware consistently.
7. Add integration tests for availability and overlap conflicts.
8. Add centralized logs.
9. Improve JWT logout behavior or move to secure HTTP-only cookies.
10. Move to production environment variables and HTTPS.
11. Add rate limiting and monitoring.
12. Remove test appointments and development credentials.

## 12.3 A beginner's mental model

Think of the project as four layers:

```text
React: What the user sees and controls
Express: What the server accepts and validates
Business service: How booking rules are calculated
PostgreSQL: What is permanently stored and protected
```

When debugging, ask:

1. Did React send the correct request?
2. Did Express receive the correct route and body?
3. Did the controller or service return an error?
4. Did the model receive the correct values?
5. Did PostgreSQL accept or reject the SQL operation?

If you can trace a request through these five questions, you can understand almost every feature in this project.
