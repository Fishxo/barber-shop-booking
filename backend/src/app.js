require('dotenv').config();

// Opening hours are in shop time, but hosted servers usually run on UTC.
process.env.TZ = process.env.TZ || 'Africa/Addis_Ababa';

const express = require('express');
const cors = require('cors');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const adminAppointmentRoutes = require('./routes/adminAppointmentRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const adminServiceRoutes = require('./routes/adminServiceRoutes');
const businessHoursRoutes = require('./routes/businessHoursRoutes');
const adminBarberRoutes = require('./routes/adminBarberRoutes');
const { listBarbers } = require('./controllers/barberController');
const { listBusinessHours } = require('./controllers/businessHoursController');

const app = express();

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api/admin', authRoutes);
app.use('/api/admin/appointments', adminAppointmentRoutes);
app.use('/api/admin/services', adminServiceRoutes);
app.use('/api/admin/business-hours', businessHoursRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/admin/barbers', adminBarberRoutes);
app.get('/api/barbers', listBarbers);
app.get('/api/business-hours', listBusinessHours);
app.use('/api/appointments', appointmentRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
