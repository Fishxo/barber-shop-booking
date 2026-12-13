const express = require('express');
const { listServices, createService, updateService, deleteService } = require('../controllers/serviceController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', listServices);
router.post('/admin', requireAuth, createService);
router.put('/admin/:id', requireAuth, updateService);
router.delete('/admin/:id', requireAuth, deleteService);

module.exports = router;
