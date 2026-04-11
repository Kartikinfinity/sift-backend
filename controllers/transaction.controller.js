// controllers/transaction.controller.js

const Transaction = require('../models/Transaction');
const paginate = require('../utils/paginate');
const logger = require('../config/logger');


// ─────────────────────────────────────────────────────────────
// @desc    Get my transactions (buyer or seller)
// @route   GET /api/transactions
// @access  Private
// ─────────────────────────────────────────────────────────────
const getMyTransactions = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);

    const filter = {
      $or: [
        { buyer: req.user._id },
        { seller: req.user._id },
      ],
    };

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate('batch')
        .populate('buyer', 'name businessName')
        .populate('seller', 'name businessName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Transaction.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: transactions.length,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      transactions,
    });

  } catch (error) {
    logger.error('Get Transactions Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error fetching transactions.',
    });
  }
};


// ─────────────────────────────────────────────────────────────
// @desc    Get single transaction
// @route   GET /api/transactions/:id
// @access  Private
// ─────────────────────────────────────────────────────────────
const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('batch')
      .populate('buyer', 'name businessName')
      .populate('seller', 'name businessName')
      .populate('connection')
      .populate('offer');

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found.',
      });
    }

    // Only buyer or seller can view
    if (
      transaction.buyer._id.toString() !== req.user._id.toString() &&
      transaction.seller._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this transaction.',
      });
    }

    res.status(200).json({
      success: true,
      transaction,
    });

  } catch (error) {
    logger.error('Get Transaction Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error fetching transaction.',
    });
  }
};


module.exports = {
  getMyTransactions,
  getTransactionById,
};