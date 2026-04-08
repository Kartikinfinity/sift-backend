// routes/connection.routes.js

const express = require('express');
const router = express.Router();

const {
  sendConnectionRequest,
  respondToRequest,
  getMyConnections,
  getPendingRequests,
} = require('../controllers/connection.controller');

const { protect } = require('../middleware/authMiddleware');


// 🔐 Protect all routes
router.use(protect);


// ─────────────────────────────────────────────
// 🤝 CONNECTION ACTIONS
// ─────────────────────────────────────────────

// Send connection request
router.post('/request', sendConnectionRequest);

// Accept / Reject request
router.patch('/:id/respond', respondToRequest);


// ─────────────────────────────────────────────
// 📡 CONNECTION DATA
// ─────────────────────────────────────────────

// Get accepted connections (network)
router.get('/', getMyConnections);

// Get pending requests (received)
router.get('/requests', getPendingRequests);


module.exports = router;