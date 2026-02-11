const express = require('express');
const router = express.Router();
const { getTransactions, addTransaction, deleteTransaction, updateTransaction } = require('../controllers/transactionController');
const { protect } = require('../middleware/authMiddleware');

router.get('/all', protect, getTransactions);
router.post('/add', protect, addTransaction);
router.delete('/delete/:id', protect, deleteTransaction);
router.put('/update/:id', protect, updateTransaction);

// Also support RESTful standard just in case
router.get('/', protect, getTransactions);
router.post('/', protect, addTransaction);

module.exports = router;
