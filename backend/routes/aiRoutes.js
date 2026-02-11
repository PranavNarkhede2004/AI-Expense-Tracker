const express = require('express');
const router = express.Router();
const { getPrediction, getInsights } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

router.post('/predict', protect, getPrediction);
router.get('/insights', protect, getInsights);

module.exports = router;
