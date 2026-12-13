# API smoke-test commands

## Health
curl http://localhost:5000/api/health

## Services
curl http://localhost:5000/api/services

## Protected route without token
curl -i http://localhost:5000/api/admin/appointments

## Administrator login
curl -i -X POST http://localhost:5000/api/admin/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"Admin123!"}'

## Availability
curl 'http://localhost:5000/api/appointments/availability?serviceId=<UUID>&date=2026-12-09'

## Booking
curl -i -X POST http://localhost:5000/api/appointments \
  -H 'Content-Type: application/json' \
  -d '{"serviceId":"<UUID>","appointmentDate":"2026-12-09","startTime":"09:00","customerName":"Test Customer","customerPhone":"555-0100"}'
