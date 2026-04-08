// routes/offer.routes.js

const express = require('express');
const router = express.Router();

const {
  createOffer,
  respondToOffer,
  counterOffer,
} = require('../controllers/offer.controller');

const { protect } = require('../middleware/authMiddleware');


// 🔐 Protect all routes
router.use(protect);


// ─────────────────────────────────────────────
// 💸 OFFER ACTIONS
// ─────────────────────────────────────────────

// Create new offer
router.post('/', createOffer);

// Counter offer
router.post('/counter', counterOffer);

// Accept / Reject offer
router.patch('/:id/respond', respondToOffer);


module.exports = router;