// controllers/connection.controller.js

const Connection = require('../models/Connection');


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

    res.status(201).json({
      success: true,
      message: 'Connection request sent.',
      connection,
    });

  } catch (error) {
    console.error('Send Connection Error:', error);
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

    if (!['Accepted', 'Rejected'].includes(status)) {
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

    if (status === 'Accepted') {
      connection.acceptedAt = new Date();
    }

    await connection.save();

    res.status(200).json({
      success: true,
      message: `Connection ${status.toLowerCase()}.`,
      connection,
    });

  } catch (error) {
    console.error('Respond Error:', error);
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
    const connections = await Connection.find({
      $or: [
        { requester: req.user._id },
        { recipient: req.user._id },
      ],
      status: 'Accepted',
    }).populate('requester recipient', 'name');

    res.status(200).json({
      success: true,
      count: connections.length,
      connections,
    });

  } catch (error) {
    console.error('Get Connections Error:', error);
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
      status: 'Pending',
    }).populate('requester', 'name');

    res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });

  } catch (error) {
    console.error('Pending Requests Error:', error);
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