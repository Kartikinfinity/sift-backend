// controllers/connection.controller.js

const Connection = require('../models/Connection');
const { CONNECTION_STATUS } = require('../constants/status');
const createNotification = require('../utils/createNotification');
const paginate = require('../utils/paginate');
const logger = require('../config/logger');


// ─────────────────────────────────────────────────────────────
// @desc    Send connection request
// @route   POST /api/connections/request
// @access  Private
// ─────────────────────────────────────────────────────────────
const sendConnectionRequest = async (req, res) => {
  try {
    const { recipientId } = req.body;

    if (!recipientId) {
      return res.status(400).json({
        success: false,
        message: 'Recipient ID is required.',
      });
    }

    // ❌ Cannot connect to self
    if (recipientId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot connect with yourself.',
      });
    }

    // 🔍 Check if connection already exists
    const existing = await Connection.findOne({
      $or: [
        { requester: req.user._id, recipient: recipientId },
        { requester: recipientId, recipient: req.user._id },
      ],
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Connection already exists or pending.',
      });
    }

    const connection = await Connection.create({
      requester: req.user._id,
      recipient: recipientId,
      initiatedBy: req.user._id,
    });

    // Notify recipient
    await createNotification(recipientId, req.user._id, 'connection_request', connection._id, 'Connection');

    res.status(201).json({
      success: true,
      message: 'Connection request sent.',
      connection,
    });

  } catch (error) {
    logger.error('Send Connection Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error sending request.',
    });
  }
};


// ─────────────────────────────────────────────────────────────
// @desc    Respond to connection request
// @route   PATCH /api/connections/:id/respond
// @access  Private
// ─────────────────────────────────────────────────────────────
const respondToRequest = async (req, res) => {
  try {
    const { status } = req.body;

    if (![CONNECTION_STATUS.ACCEPTED, CONNECTION_STATUS.REJECTED].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be Accepted or Rejected.',
      });
    }

    const connection = await Connection.findById(req.params.id);

    if (!connection) {
      return res.status(404).json({
        success: false,
        message: 'Connection not found.',
      });
    }

    // Only recipient can respond
    if (connection.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to respond.',
      });
    }

    connection.status = status;

    if (status === CONNECTION_STATUS.ACCEPTED) {
      connection.acceptedAt = new Date();
      // Notify the initiator that connection was accepted
      await createNotification(connection.initiatedBy, req.user._id, 'connection_accepted', connection._id, 'Connection');
    }

    await connection.save();

    res.status(200).json({
      success: true,
      message: `Connection ${status.toLowerCase()}.`,
      connection,
    });

  } catch (error) {
    logger.error('Respond Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error responding to request.',
    });
  }
};


// ─────────────────────────────────────────────────────────────
// @desc    Get all accepted connections (network)
// @route   GET /api/connections
// @access  Private
// ─────────────────────────────────────────────────────────────
const getMyConnections = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);

    const filter = {
      $or: [
        { requester: req.user._id },
        { recipient: req.user._id },
      ],
      status: CONNECTION_STATUS.ACCEPTED,
    };

    const [connections, total] = await Promise.all([
      Connection.find(filter)
        .populate('requester recipient', 'name')
        .skip(skip)
        .limit(limit),
      Connection.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: connections.length,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      connections,
    });

  } catch (error) {
    logger.error('Get Connections Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error fetching connections.',
    });
  }
};


// ─────────────────────────────────────────────────────────────
// @desc    Get pending requests (received)
// @route   GET /api/connections/requests
// @access  Private
// ─────────────────────────────────────────────────────────────
const getPendingRequests = async (req, res) => {
  try {
    const requests = await Connection.find({
      recipient: req.user._id,
      status: CONNECTION_STATUS.PENDING,
    }).populate('requester', 'name');

    res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });

  } catch (error) {
    logger.error('Pending Requests Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error fetching requests.',
    });
  }
};


module.exports = {
  sendConnectionRequest,
  respondToRequest,
  getMyConnections,
  getPendingRequests,
};