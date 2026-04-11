// utils/createNotification.js

const createNotification = async (recipientId, senderId, type, referenceId, referenceModel) => {
  try {
    const Notification = require('../models/Notification');
    await Notification.create({ recipient: recipientId, sender: senderId, type, referenceId, referenceModel });
  } catch (err) {
    // Non-fatal — log but do not throw
    const logger = require('../config/logger');
    logger.error('Failed to create notification', { err });
  }
};

module.exports = createNotification;
