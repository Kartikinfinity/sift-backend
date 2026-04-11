// routes/notification.routes.js

const express = require('express');
const router = express.Router();

const {
  getMyNotifications,
  markAsRead,
  markAllRead,
  getUnreadCount,
} = require('../controllers/notification.controller');

const { protect } = require('../middleware/authMiddleware');


// 🔐 Protect all routes
router.use(protect);


// GET → Paginated notifications
router.get('/', getMyNotifications);

// GET → Unread count
router.get('/count', getUnreadCount);

// PATCH → Mark all as read
router.patch('/read-all', markAllRead);

// PATCH → Mark single as read
router.patch('/:id/read', markAsRead);


module.exports = router;
