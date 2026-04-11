// controllers/batchController.js

const Batch = require('../models/Batch');
const crypto = require('crypto');
const { BATCH_STATUS } = require('../constants/status');
const paginate = require('../utils/paginate');
const logger = require('../config/logger');


// ─────────────────────────────────────────────────────────────────────────────
// @desc    Create a new batch
// @route   POST /api/batches
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const createBatch = async (req, res) => {
  try {
    const { aiData, weight, location, notes } = req.body;

    // 1. Validate AI data
    if (
      !aiData ||
      !aiData.plasticType ||
      !aiData.grade ||
      !aiData.cleanliness ||
      aiData.contamination === undefined ||
      !aiData.verificationHash
    ) {
      return res.status(400).json({
        success: false,
        message: 'AI data is required and must be complete.',
      });
    }

    // 2. Validate weight
    if (!weight || !weight.value || !weight.proofImage) {
      return res.status(400).json({
        success: false,
        message: 'Weight value and proof image are required.',
      });
    }

    // 🔐 Generate QR Code Hash
    const qrCodeHash = crypto.randomBytes(16).toString('hex');

    // 3. Create batch
    const batch = await Batch.create({
      owner: req.user._id,
      aiData,
      weight,
      qrCodeHash,
      location: location || req.user.location,
      notes: notes || null,
      status: BATCH_STATUS.HOLD,
    });

    res.status(201).json({
      success: true,
      message: 'Batch created successfully.',
      batch,
    });

  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        message: messages.join('. '),
      });
    }

    logger.error('Create Batch Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error creating batch.',
    });
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get all batches for logged in user (inventory)
// @route   GET /api/batches
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const getMyBatches = async (req, res) => {
  try {
    const { status } = req.query;
    const { page, limit, skip } = paginate(req.query);

    const filter = { owner: req.user._id };
    if (status) filter.status = status;

    const [batches, total] = await Promise.all([
      Batch.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Batch.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: batches.length,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      batches,
    });

  } catch (error) {
    logger.error('Get Batches Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error fetching batches.',
    });
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// @desc    Get single batch by ID
// @route   GET /api/batches/:id
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const getBatchById = async (req, res) => {
  try {
    const batch = await Batch.findById(req.params.id)
      .populate('owner', 'name');

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found.',
      });
    }

    // Ownership check
    if (batch.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied.',
      });
    }

    res.status(200).json({
      success: true,
      batch,
    });

  } catch (error) {
    logger.error('Get Batch Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error fetching batch.',
    });
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// @desc    Update batch status (Hold → Ready → Sold)
// @route   PATCH /api/batches/:id/status
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const updateBatchStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const validStatuses = Object.values(BATCH_STATUS);
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value.',
      });
    }

    const batch = await Batch.findById(req.params.id);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found.',
      });
    }

    if (batch.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized.',
      });
    }

    // A sold batch cannot be cancelled
    if (batch.status === BATCH_STATUS.SOLD && status === BATCH_STATUS.CANCELLED) {
      return res.status(400).json({
        success: false,
        message: 'A sold batch cannot be cancelled.',
      });
    }

    // Enforce forward-only status transition
    const flow = {
      [BATCH_STATUS.HOLD]: 0,
      [BATCH_STATUS.READY]: 1,
      [BATCH_STATUS.SOLD]: 2,
      [BATCH_STATUS.CANCELLED]: 3,
    };
    if (flow[status] < flow[batch.status]) {
      return res.status(400).json({
        success: false,
        message: `Cannot move from ${batch.status} to ${status}.`,
      });
    }

    batch.status = status;
    await batch.save();

    res.status(200).json({
      success: true,
      message: `Batch updated to ${status}.`,
      batch,
    });

  } catch (error) {
    logger.error('Update Status Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error updating status.',
    });
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// @desc    Split a batch
// @route   POST /api/batches/:id/split
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const splitBatch = async (req, res) => {
  try {
    const { splitWeight, splitProofImage } = req.body;

    const originalBatch = await Batch.findById(req.params.id);

    if (!originalBatch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found.',
      });
    }

    if (originalBatch.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized.',
      });
    }

    if (originalBatch.status === BATCH_STATUS.SOLD) {
      return res.status(400).json({
        success: false,
        message: 'Cannot split sold batch.',
      });
    }

    if (!splitWeight || splitWeight <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid split weight.',
      });
    }

    if (splitWeight >= originalBatch.weight.value) {
      return res.status(400).json({
        success: false,
        message: 'Split weight must be less than original weight.',
      });
    }

    const remainingWeight = originalBatch.weight.value - splitWeight;

    // 🔐 New QR for child batch
    const qrCodeHash = crypto.randomBytes(16).toString('hex');

    const newBatch = await Batch.create({
      owner: req.user._id,
      aiData: originalBatch.aiData,
      weight: {
        value: splitWeight,
        unit: originalBatch.weight.unit,
        proofImage: splitProofImage || originalBatch.weight.proofImage,
      },
      qrCodeHash,
      location: originalBatch.location,
      status: originalBatch.status,
      isSplit: true,
      parentBatch: originalBatch._id,
    });

    // Update original
    originalBatch.weight.value = remainingWeight;
    originalBatch.isSplit = true;
    await originalBatch.save();

    res.status(201).json({
      success: true,
      message: 'Batch split successfully.',
      originalBatch,
      newBatch,
    });

  } catch (error) {
    logger.error('Split Batch Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error splitting batch.',
    });
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// @desc    Marketplace (Ready batches)
// @route   GET /api/batches/marketplace
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
const getMarketplace = async (req, res) => {
  try {
    const { plasticType, grade, minWeight, maxWeight } = req.query;
    const { page, limit, skip } = paginate(req.query);

    const filter = {
      status: BATCH_STATUS.READY,
      owner: { $ne: req.user._id },
    };

    if (plasticType) filter['aiData.plasticType'] = plasticType;
    if (grade) filter['aiData.grade'] = grade;
    if (minWeight) filter['weight.value'] = { $gte: Number(minWeight) };
    if (maxWeight) {
      filter['weight.value'] = {
        ...filter['weight.value'],
        $lte: Number(maxWeight),
      };
    }

    const [batches, total] = await Promise.all([
      Batch.find(filter)
        .populate('owner', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Batch.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: batches.length,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      batches,
    });

  } catch (error) {
    logger.error('Marketplace Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error fetching marketplace.',
    });
  }
};


module.exports = {
  createBatch,
  getMyBatches,
  getBatchById,
  updateBatchStatus,
  splitBatch,
  getMarketplace,
};