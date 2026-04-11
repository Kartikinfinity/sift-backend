// routes/dashboard.routes.js

const express = require('express');
const router = express.Router();

const { getDashboardSummary } = require('../controllers/dashboard.controller');
const { protect } = require('../middleware/authMiddleware');


// 🔐 Protect all routes
router.use(protect);

// GET → Dashboard summary
router.get('/summary', getDashboardSummary);


module.exports = router;
