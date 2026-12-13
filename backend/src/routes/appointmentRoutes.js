const express = require('express');
const {
  getAvailability,
  createAppointment,
  trackAppointment,
  listAppointments,
  getAppointment,
  updateStatus,
} = require('../controllers/appointmentController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/availability', getAvailability);
router.post('/', createAppointment);
router.get('/track/:phone', trackAppointment);

router.get('/admin/all', requireAuth, listAppointments);
router.get('/admin/:id', requireAuth, getAppointment);
router.patch('/admin/:id/status', requireAuth, updateStatus);

module.exports = router;
