// controllers/offer.controller.js

const Offer = require('../models/Offer');
const Batch = require('../models/Batch');
const Connection = require('../models/Connection');
const Transaction = require('../models/Transaction');
const { generateTransactionPDF } = require('../services/pdf.services');
const { BATCH_STATUS, CONNECTION_STATUS, OFFER_STATUS } = require('../constants/status');
const createNotification = require('../utils/createNotification');
const logger = require('../config/logger');


// ─────────────────────────────────────────────────────────────
// @desc    Create / Send Offer
// @route   POST /api/offers
// @access  Private
// ─────────────────────────────────────────────────────────────
const createOffer = async (req, res) => {
  try {
    const { connectionId, batchId, price } = req.body;

    if (!connectionId || !batchId || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'connectionId, batchId and price are required.',
      });
    }

    // Validate batch
    const batch = await Batch.findById(batchId);
    if (!batch || batch.status === BATCH_STATUS.SOLD) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or already sold batch.',
      });
    }

    // Validate connection
    const connection = await Connection.findById(connectionId);
    if (!connection || connection.status !== CONNECTION_STATUS.ACCEPTED) {
      return res.status(400).json({
        success: false,
        message: 'Valid accepted connection required.',
      });
    }

    // Prevent duplicate active offers
    const existingOffer = await Offer.findOne({
      connection: connectionId,
      batch: batchId,
      status: OFFER_STATUS.PENDING,
    });

    if (existingOffer) {
      return res.status(400).json({
        success: false,
        message: 'An active offer already exists for this batch.',
      });
    }

    const offer = await Offer.create({
      connection: connectionId,
      batch: batchId,
      proposedBy: req.user._id,
      price,
    });

    // Notify batch owner
    await createNotification(batch.owner, req.user._id, 'offer_received', offer._id, 'Offer');

    res.status(201).json({
      success: true,
      message: 'Offer created successfully.',
      offer,
    });

  } catch (error) {
    logger.error('Create Offer Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error creating offer.',
    });
  }
};


// ─────────────────────────────────────────────────────────────
// @desc    Respond to Offer (Accept / Reject)
// @route   PATCH /api/offers/:id/respond
// @access  Private
// ─────────────────────────────────────────────────────────────
const respondToOffer = async (req, res) => {
  try {
    const { status } = req.body;

    if (![OFFER_STATUS.ACCEPTED, OFFER_STATUS.REJECTED].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be Accepted or Rejected.',
      });
    }

    const offer = await Offer.findById(req.params.id)
      .populate('batch')
      .populate('connection');

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found.',
      });
    }

    // Prevent self-response
    if (offer.proposedBy.toString() === req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You cannot respond to your own offer.',
      });
    }

    // Prevent re-processing
    if (offer.status !== OFFER_STATUS.PENDING) {
      return res.status(400).json({
        success: false,
        message: 'Offer already processed.',
      });
    }

    const batch = offer.batch;

    // ───────────── REJECT ─────────────
    if (status === OFFER_STATUS.REJECTED) {
      offer.status = OFFER_STATUS.REJECTED;
      await offer.save();

      // Notify offer proposer
      await createNotification(offer.proposedBy, req.user._id, 'offer_rejected', offer._id, 'Offer');

      return res.status(200).json({
        success: true,
        message: 'Offer rejected.',
        offer,
      });
    }

    // ───────────── ACCEPT ─────────────
    if (status === OFFER_STATUS.ACCEPTED) {

      if (batch.status === BATCH_STATUS.SOLD) {
        return res.status(400).json({
          success: false,
          message: 'Batch already sold.',
        });
      }

      const connection = offer.connection;

      const seller = batch.owner;

      // Determine buyer
      let buyer;
      if (offer.proposedBy.toString() === seller.toString()) {
        buyer =
          connection.requester.toString() === seller.toString()
            ? connection.recipient
            : connection.requester;
      } else {
        buyer = offer.proposedBy;
      }

      // Mark batch as sold
      batch.status = BATCH_STATUS.SOLD;
      await batch.save();

      // Reject all other pending offers for this batch
      await Offer.updateMany(
        {
          batch: batch._id,
          status: OFFER_STATUS.PENDING,
          _id: { $ne: offer._id },
        },
        { status: OFFER_STATUS.REJECTED }
      );

      // Create transaction
      const transaction = await Transaction.create({
        batch: batch._id,
        buyer,
        seller,
        connection: connection._id,
        offer: offer._id,
        finalPrice: offer.price,
      });

      // 🧾 Populate transaction for PDF with real names
      const populatedTx = await Transaction.findById(transaction._id)
        .populate('buyer', 'name businessName location')
        .populate('seller', 'name businessName location')
        .populate('batch', 'aiData weight batchId');

      // 🧾 Generate PDF Certificate
      const pdfUrl = await generateTransactionPDF(populatedTx);

      transaction.certificateUrl = pdfUrl;
      await transaction.save();

      // Update offer status
      offer.status = OFFER_STATUS.ACCEPTED;
      await offer.save();

      // Notify offer proposer
      await createNotification(offer.proposedBy, req.user._id, 'offer_accepted', offer._id, 'Offer');

      return res.status(200).json({
        success: true,
        message: 'Offer accepted. Transaction completed.',
        offer,
        transaction,
      });
    }

  } catch (error) {
    logger.error('Respond Offer Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error responding to offer.',
    });
  }
};


// ─────────────────────────────────────────────────────────────
// @desc    Counter Offer
// @route   POST /api/offers/counter
// @access  Private
// ─────────────────────────────────────────────────────────────
const counterOffer = async (req, res) => {
  try {
    const { connectionId, batchId, price } = req.body;

    if (!connectionId || !batchId || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'connectionId, batchId and price are required.',
      });
    }

    const batch = await Batch.findById(batchId);

    if (!batch || batch.status === BATCH_STATUS.SOLD) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or already sold batch.',
      });
    }

    // Reject all previous pending offers
    await Offer.updateMany(
      {
        connection: connectionId,
        batch: batchId,
        status: OFFER_STATUS.PENDING,
      },
      { status: OFFER_STATUS.REJECTED }
    );

    const newOffer = await Offer.create({
      connection: connectionId,
      batch: batchId,
      proposedBy: req.user._id,
      price,
      isCounter: true,
    });

    // Notify batch owner
    await createNotification(batch.owner, req.user._id, 'counter_offer', newOffer._id, 'Offer');

    res.status(201).json({
      success: true,
      message: 'Counter offer placed.',
      offer: newOffer,
    });

  } catch (error) {
    logger.error('Counter Offer Error', { error });
    res.status(500).json({
      success: false,
      message: 'Server error creating counter offer.',
    });
  }
};


module.exports = {
  createOffer,
  respondToOffer,
  counterOffer,
};