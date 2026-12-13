const express = require('express');
const { listAppointments, getAppointment, updateStatus, resetAppointments } = require('../controllers/appointmentController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);
router.get('/', listAppointments);
router.post('/reset', resetAppointments);
router.get('/:id', getAppointment);
router.patch('/:id/status', updateStatus);

module.exports = router;
