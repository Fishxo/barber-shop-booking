# Barbershop Appointment Booking System — Project Guide

## 1. Project overview

This application allows customers to discover barbershop services, book appointments, receive a booking reference, and track appointments using their phone number. A shop administrator can securely manage appointments, services, business hours, and dashboard statistics.

The project uses:

- React and Vite for the frontend
- Tailwind CSS for styling
- Axios for API requests
- React Router for navigation
- Node.js and Express for the backend
- PostgreSQL for persistent data
- The `pg` package for raw SQL
- BCrypt for administrator password hashing
- JWT for administrator authentication

## 2. Project structure

```text
barber_shop/
├── frontend/
│   ├── src/
│   │   ├── assets/       # Local photographs
│   │   ├── components/   # Shared layout and protected routes
│   │   ├── context/      # Administrator authentication state
│   │   ├── pages/        # Public and administrator pages
│   │   └── services/     # Axios API client
│   └── package.json
│
├── backend/
│   ├── migrations/       # PostgreSQL schema migration
│   ├── src/
│   │   ├── config/       # Database pool configuration
│   │   ├── controllers/  # HTTP request handling
│   │   ├── middleware/   # Authentication and errors
│   │   ├── models/       # Raw SQL database operations
│   │   ├── routes/       # Express REST routes
│   │   ├── services/     # Booking business logic
│   │   ├── utils/        # Booking reference generation
│   │   ├── app.js        # Express application
│   │   ├── server.js     # Server startup
│   │   ├── migrate.js    # Migration runner
│   │   └── seed.js       # Initial data runner
│   └── package.json
│
├── README.md
└── PROJECT_GUIDE.md
```

## 3. Database structure

### Admins

Stores administrator login information:

- `id`
- `name`
- `username`
- `password_hash`
- `created_at`

### Services

Stores bookable services:

- `id`
- `name`
- `description`
- `price`
- `duration_minutes`
- `is_active`
- `created_at`
- `updated_at`

### Appointments

Stores customer appointments:

- `id`
- `customer_name`
- `customer_phone`
- `service_id`
- `appointment_date`
- `start_time`
- `end_time`
- `status`
- `booking_reference`
- `created_at`
- `updated_at`

Valid statuses are:

- `PENDING`
- `APPROVED`
- `REJECTED`
- `COMPLETED`
- `CANCELLED`

Only `PENDING` and `APPROVED` appointments block availability.

### Business_Hours

Stores opening hours for each day:

- `day_of_week` — 0 is Sunday and 6 is Saturday
- `opening_time`
- `closing_time`
- `is_closed`

## 4. Booking workflow

1. The customer opens the home page.
2. The customer selects a service.
3. The customer chooses an appointment date.
4. The backend calculates available slots.
5. The customer enters a name and phone number.
6. The backend validates the service and selected time.
7. The appointment is created with `PENDING` status.
8. The customer receives a booking reference.
9. The administrator approves, rejects, cancels, or completes the appointment.
10. The customer tracks the latest appointment using the phone number.

## 5. Main public pages

- `/` — Home page
- `/services` — Available services
- `/book` — Service, date, time, and customer details
- `/confirmation` — Booking confirmation
- `/track` — Track by customer phone number
- `/admin/login` — Administrator login
- `/admin` — Protected administrator dashboard

## 6. API endpoints

### Public

- `GET /api/services`
- `GET /api/appointments/availability?serviceId=<UUID>&date=YYYY-MM-DD`
- `POST /api/appointments`
- `GET /api/appointments/track/:phone`

### Authentication

- `POST /api/admin/login`
- `POST /api/admin/logout`

### Administrator appointments

- `GET /api/admin/appointments`
- `GET /api/admin/appointments/:id`
- `PATCH /api/admin/appointments/:id/status`

### Administrator services

- `POST /api/admin/services`
- `PUT /api/admin/services/:id`
- `DELETE /api/admin/services/:id`

### Administrator business hours

- `GET /api/admin/business-hours`
- `PUT /api/admin/business-hours`

## 7. Administrator credentials

Development credentials:

- Username: `admin`
- Password: `Admin123!`

These credentials are only for local development. They must be changed before deployment.

## 8. How to start the project

Start PostgreSQL and ensure the `barbershop` database is available.

### Backend

```bash
cd /mnt/projects/barber_shop/backend
npm install
npm run migrate
npm run seed
npm start
```

Backend URL:

```text
http://localhost:5000
```

### Frontend

```bash
cd /mnt/projects/barber_shop/frontend
npm install
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## 9. Environment variables

### Backend

Copy `backend/.env.example` to `backend/.env`, then configure:

- `PORT`
- `NODE_ENV`
- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `CLIENT_ORIGIN`
- `APP_TIMEZONE`

### Frontend

Copy `frontend/.env.example` to `frontend/.env` if necessary:

- `VITE_API_URL=http://localhost:5000/api`

## 10. Important safety rules

- Customers do not need accounts.
- The backend validates all booking requests; the frontend is not trusted.
- Past dates and times cannot be booked.
- Appointments cannot be placed outside business hours.
- Inactive services cannot be booked.
- Overlapping `PENDING` or `APPROVED` appointments are blocked.
- Rejected and cancelled appointments do not block availability.
- Database constraints and advisory locking prevent concurrent double booking.
- Administrator endpoints require a JWT bearer token.
- SQL values are passed using PostgreSQL parameters rather than string concatenation.

## 11. Local database commands

Create and initialize the database:

```bash
PGPASSWORD=54321 createdb -h localhost -U postgres barbershop
cd /mnt/projects/barber_shop/backend
npm run migrate
npm run seed
```

Connect to the database:

```bash
PGPASSWORD=54321 psql -h localhost -U postgres -d barbershop
```

Useful SQL:

```sql
SELECT * FROM services;
SELECT * FROM appointments;
SELECT * FROM business_hours;
SELECT * FROM admins;
```

## 12. Common problems

### Port 5173 already in use

A Vite process may already be running. Stop it and restart:

```bash
pkill -f '/frontend/node_modules/.bin/vite'
cd /mnt/projects/barber_shop/frontend
npm run dev
```

### Port 5000 already in use

Stop the backend process:

```bash
pkill -f 'node src/server.js'
cd /mnt/projects/barber_shop/backend
npm start
```

### Database authentication error

Check `DATABASE_URL` in `backend/.env` and verify PostgreSQL with:

```bash
PGPASSWORD=54321 psql -h localhost -U postgres -d barbershop -c 'select 1'
```

### Frontend cannot reach the backend

Verify:

- Backend is running on port 5000.
- `VITE_API_URL` is `http://localhost:5000/api`.
- CORS allows `http://localhost:5173`.

## 13. Security before deployment

Before production:

- Replace `JWT_SECRET` with a strong random value.
- Remove or change the development administrator password.
- Change the PostgreSQL password and restrict database access.
- Configure HTTPS and a production CORS origin.
- Add rate limiting and stronger input validation.
- Store environment variables in the deployment platform.
- Remove test appointments and credentials from the database.
