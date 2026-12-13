const express = require('express');
const { listAllBarbers, createBarber, updateBarber } = require('../controllers/barberController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireAuth);
router.get('/', listAllBarbers);
router.post('/', createBarber);
router.put('/:id', updateBarber);

module.exports = router;
