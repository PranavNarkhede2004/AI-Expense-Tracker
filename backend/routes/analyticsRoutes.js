const express = require('express');
const router = express.Router();
const { getMonthlyAnalytics, getCategoryAnalytics, getFinancialReport, getRangeStats } = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');

router.get('/monthly', protect, getMonthlyAnalytics);
router.get('/category', protect, getCategoryAnalytics);
router.get('/report', protect, getFinancialReport);
router.get('/stats', protect, getRangeStats);

module.exports = router;
