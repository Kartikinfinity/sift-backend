// routes/transaction.routes.js

const express = require('express');
const router = express.Router();

const {
  getMyTransactions,
  getTransactionById,
} = require('../controllers/transaction.controller');

const { protect } = require('../middleware/authMiddleware');


// 🔐 Protect all routes
router.use(protect);


// Get all my transactions
router.get('/', getMyTransactions);

// Get single transaction
router.get('/:id', getTransactionById);


module.exports = router;