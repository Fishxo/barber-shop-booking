const express = require('express');
const { listBusinessHours, updateBusinessHours, listDateOverrides, saveDateOverride, deleteDateOverride } = require('../controllers/businessHoursController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', requireAuth, listBusinessHours);
router.put('/', requireAuth, updateBusinessHours);
router.get('/dates', requireAuth, listDateOverrides);
router.put('/dates/:date', requireAuth, saveDateOverride);
router.delete('/dates/:date', requireAuth, deleteDateOverride);

module.exports = router;
