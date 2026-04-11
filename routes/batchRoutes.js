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

const { protect, restrictTo } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { createBatchSchema, updateStatusSchema } = require('../validators/batch.validators');


// 🔐 Apply auth middleware to all routes
router.use(protect);


// ─────────────────────────────────────────────────────────────
// 📦 INVENTORY ROUTES (Aggregator / Wholesaler own data)
// ─────────────────────────────────────────────────────────────

// GET → Fetch all batches of logged-in user (Inventory)
router.get('/', getMyBatches);

// POST → Create new batch (aggregators only)
router.post('/', restrictTo('aggregator'), validate(createBatchSchema), createBatch);


// ─────────────────────────────────────────────────────────────
// 🌍 MARKETPLACE (Ready-to-sell batches)
// ─────────────────────────────────────────────────────────────

// GET → Explore available batches (wholesalers only)
router.get('/marketplace', restrictTo('wholesaler'), getMarketplace);


// ─────────────────────────────────────────────────────────────
// 📦 SINGLE BATCH OPERATIONS
// ─────────────────────────────────────────────────────────────

// GET → Get batch details
router.get('/:id', getBatchById);

// PATCH → Update batch status (aggregators only)
router.patch('/:id/status', restrictTo('aggregator'), validate(updateStatusSchema), updateBatchStatus);

// POST → Split batch into smaller batches (aggregators only)
router.post('/:id/split', restrictTo('aggregator'), splitBatch);


module.exports = router;