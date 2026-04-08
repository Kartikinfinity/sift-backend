// routes/batchRoutes.js

const express = require('express');
const router = express.Router();

const {
  createBatch,
  getMyBatches,
  getBatchById,
  updateBatchStatus,
  splitBatch,
  getMarketplace,
} = require('../controllers/batch.controller');

const { protect } = require('../middleware/authMiddleware');


// 🔐 Apply auth middleware to all routes
router.use(protect);


// ─────────────────────────────────────────────────────────────
// 📦 INVENTORY ROUTES (Aggregator / Wholesaler own data)
// ─────────────────────────────────────────────────────────────

// GET → Fetch all batches of logged-in user (Inventory)
router.get('/', getMyBatches);

// POST → Create new batch
router.post('/', createBatch);


// ─────────────────────────────────────────────────────────────
// 🌍 MARKETPLACE (Ready-to-sell batches)
// ─────────────────────────────────────────────────────────────

// GET → Explore available batches (excluding own)
router.get('/marketplace', getMarketplace);


// ─────────────────────────────────────────────────────────────
// 📦 SINGLE BATCH OPERATIONS
// ─────────────────────────────────────────────────────────────

// GET → Get batch details
router.get('/:id', getBatchById);

// PATCH → Update batch status (Hold → Ready → Sold)
router.patch('/:id/status', updateBatchStatus);

// POST → Split batch into smaller batches
router.post('/:id/split', splitBatch);


module.exports = router;