// controllers/dashboard.controller.js

const Batch = require('../models/Batch');
const Connection = require('../models/Connection');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const { BATCH_STATUS, CONNECTION_STATUS } = require('../constants/status');
const logger = require('../config/logger');


// ─────────────────────────────────────────────────────────────
// @desc    Get dashboard summary counts
// @route   GET /api/dashboard/summary
// @access  Private
// ─────────────────────────────────────────────────────────────
const getDashboardSummary = async (req, res) => {
  try {
    const userId = req.user._id;

    const [stockCount, listedCount, unreadNotifications, networkCount, totalDeals] = await Promise.all([
      Batch.countDocuments({ owner: userId, status: { $ne: BATCH_STATUS.SOLD } }),
      Batch.countDocuments({ owner: userId, status: BATCH_STATUS.READY }),
      Notification.countDocuments({ recipient: userId, isRead: false }),
      Connection.countDocuments({
        $or: [{ requester: userId }, { recipient: userId }],
        status: CONNECTION_STATUS.ACCEPTED,
      }),
      Transaction.countDocuments({
        $or: [{ buyer: userId }, { seller: userId }],
      }),
    ]);

    res.status(200).json({
      success: true,
      stockCount,
      listedCount,
      unreadNotifications,
      networkCount,
      totalDeals,
    });
  } catch (error) {
    logger.error('Dashboard Summary Error', { error });
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};


module.exports = { getDashboardSummary };
