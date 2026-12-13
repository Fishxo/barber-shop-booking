CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  CREATE TYPE appointment_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name VARCHAR(100) NOT NULL,
  customer_phone VARCHAR(30) NOT NULL,
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  appointment_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status appointment_status NOT NULL DEFAULT 'PENDING',
  booking_reference VARCHAR(20) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_appointment_time CHECK (start_time < end_time)
);

CREATE TABLE IF NOT EXISTS business_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  opening_time TIME,
  closing_time TIME,
  is_closed BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (day_of_week),
  CONSTRAINT valid_business_hours CHECK (
    is_closed
    OR (opening_time IS NOT NULL AND closing_time IS NOT NULL AND opening_time < closing_time)
  )
);

CREATE TABLE IF NOT EXISTS barbers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- A shop always has at least one barber; the admin can rename this one.
INSERT INTO barbers (name) SELECT 'Barber 1' WHERE NOT EXISTS (SELECT 1 FROM barbers);

ALTER TABLE appointments ADD COLUMN IF NOT EXISTS barber_id UUID REFERENCES barbers(id) ON DELETE RESTRICT;
-- Bookings made before there were several barbers belong to the first one.
UPDATE appointments SET barber_id = (SELECT id FROM barbers ORDER BY is_active DESC, created_at, id LIMIT 1)
WHERE barber_id IS NULL;
ALTER TABLE appointments ALTER COLUMN barber_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_appointments_barber ON appointments(barber_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_service ON appointments(service_id);
CREATE INDEX IF NOT EXISTS idx_appointments_reference ON appointments(booking_reference);
CREATE INDEX IF NOT EXISTS idx_appointments_conflicts
  ON appointments(service_id, appointment_date, start_time, end_time)
  WHERE status IN ('PENDING', 'APPROVED');

CREATE OR REPLACE FUNCTION prevent_appointment_overlap()
RETURNS TRIGGER AS $$
BEGIN
  -- A booking that names no barber goes to the first one.
  IF NEW.barber_id IS NULL THEN
    SELECT id INTO NEW.barber_id FROM barbers ORDER BY is_active DESC, created_at, id LIMIT 1;
  END IF;

  IF NEW.status IN ('PENDING', 'APPROVED') THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.appointment_date::text, 0));

    IF EXISTS (
      SELECT 1
      FROM appointments existing
      WHERE existing.id IS DISTINCT FROM NEW.id
        AND existing.appointment_date = NEW.appointment_date
        AND existing.barber_id = NEW.barber_id
        AND existing.status IN ('PENDING', 'APPROVED')
        AND NEW.start_time < existing.end_time
        AND NEW.end_time > existing.start_time
    ) THEN
      RAISE EXCEPTION 'The selected appointment time overlaps another appointment'
        USING ERRCODE = '23P01';
    END IF;
  END IF;

  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_appointment_overlap ON appointments;
CREATE TRIGGER trg_prevent_appointment_overlap
BEFORE INSERT OR UPDATE OF barber_id, service_id, appointment_date, start_time, end_time, status
ON appointments
FOR EACH ROW
EXECUTE FUNCTION prevent_appointment_overlap();

-- Admin's choice for one specific date; it wins over the weekly hours.
CREATE TABLE IF NOT EXISTS date_overrides (
  day DATE PRIMARY KEY,
  is_closed BOOLEAN NOT NULL,
  opening_time TIME,
  closing_time TIME,
  CONSTRAINT valid_override_hours CHECK (
    is_closed
    OR (opening_time IS NOT NULL AND closing_time IS NOT NULL AND opening_time < closing_time)
  )
);

-- Supabase offers every table in the public schema through its web API. Row level security
-- with no policies closes that door. The backend connects as the table owner, so it is unaffected.
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE date_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE barbers ENABLE ROW LEVEL SECURITY;

ALTER FUNCTION prevent_appointment_overlap() SET search_path = public;
