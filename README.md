# Barbershop Appointment Booking System

## Project structure

- `frontend/` — React, Tailwind CSS, Axios, and React Router
- `backend/` — Express API, PostgreSQL, and raw SQL through `pg`

## Phase 1 setup

### Backend

1. Copy `backend/.env.example` to `backend/.env`.
2. Create the PostgreSQL database and set `DATABASE_URL`.
3. Run `cd backend && npm install && npm run migrate && npm run seed && npm run dev`.

### Frontend

1. Copy `frontend/.env.example` to `frontend/.env` if needed.
2. Run `cd frontend && npm install && npm run dev`.

The frontend uses `http://localhost:5173` and the API uses `http://localhost:5000` by default.
