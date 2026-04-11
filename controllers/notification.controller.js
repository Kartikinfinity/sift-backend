// controllers/notification.controller.js

const Notification = require('../models/Notification');
const paginate = require('../utils/paginate');
const logger = require('../config/logger');


// ─────────────────────────────────────────────────────────────
// @desc    Get my notifications (paginated)
// @route   GET /api/notifications
// @access  Private
// ─────────────────────────────────────────────────────────────
const getMyNotifications = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const { unreadOnly } = req.query;

    const filter = { recipient: req.user._id };
    if (unreadOnly === 'true') filter.isRead = false;

    const [notifications, total] = await Promise.all([
      Notification.find(filter)
        .populate('sender', 'name businessName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: notifications.length,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      notifications,
    });
  } catch (error) {
    logger.error('Get Notifications Error', { error });
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};


// ─────────────────────────────────────────────────────────────
// @desc    Mark single notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
// ─────────────────────────────────────────────────────────────
const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    if (notification.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    notification.isRead = true;
    await notification.save();

    res.status(200).json({ success: true, message: 'Notification marked as read.', notification });
  } catch (error) {
    logger.error('Mark As Read Error', { error });
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};


// ─────────────────────────────────────────────────────────────
// @desc    Mark all notifications as read
// @route   PATCH /api/notifications/read-all
// @access  Private
// ─────────────────────────────────────────────────────────────
const markAllRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    );

    res.status(200).json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    logger.error('Mark All Read Error', { error });
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};


// ─────────────────────────────────────────────────────────────
// @desc    Get unread notification count
// @route   GET /api/notifications/count
// @access  Private
// ─────────────────────────────────────────────────────────────
const getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });

    res.status(200).json({ success: true, count });
  } catch (error) {
    logger.error('Unread Count Error', { error });
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};


module.exports = {
  getMyNotifications,
  markAsRead,
  markAllRead,
  getUnreadCount,
};
