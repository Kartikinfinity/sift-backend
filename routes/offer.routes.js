// routes/offer.routes.js

const express = require('express');
const router = express.Router();

const {
  createOffer,
  respondToOffer,
  counterOffer,
} = require('../controllers/offer.controller');

const { protect, restrictTo } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { createOfferSchema, counterOfferSchema } = require('../validators/offer.validators');


// 🔐 Protect all routes
router.use(protect);


// ─────────────────────────────────────────────
// 💸 OFFER ACTIONS
// ─────────────────────────────────────────────

// Create new offer (wholesalers only)
router.post('/', restrictTo('wholesaler'), validate(createOfferSchema), createOffer);

// Counter offer (wholesalers only)
router.post('/counter', restrictTo('wholesaler'), validate(counterOfferSchema), counterOffer);

// Accept / Reject offer (both roles)
router.patch('/:id/respond', respondToOffer);


module.exports = router;