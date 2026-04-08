// controllers/offer.controller.js

const Offer = require('../models/Offer');
const Batch = require('../models/Batch');
const Connection = require('../models/Connection');
const Transaction = require('../models/Transaction');
const { generateTransactionPDF } = require('../services/pdf.service');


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
    if (!batch || batch.status === 'Sold') {
      return res.status(400).json({
        success: false,
        message: 'Invalid or already sold batch.',
      });
    }

    // Validate connection
    const connection = await Connection.findById(connectionId);
    if (!connection || connection.status !== 'accepted') {
      return res.status(400).json({
        success: false,
        message: 'Valid accepted connection required.',
      });
    }

    // Prevent duplicate active offers
    const existingOffer = await Offer.findOne({
      connection: connectionId,
      batch: batchId,
      status: 'Pending',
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

    res.status(201).json({
      success: true,
      message: 'Offer created successfully.',
      offer,
    });

  } catch (error) {
    console.error('Create Offer Error:', error);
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

    if (!['Accepted', 'Rejected'].includes(status)) {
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
    if (offer.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: 'Offer already processed.',
      });
    }

    const batch = offer.batch;

    // ───────────── REJECT ─────────────
    if (status === 'Rejected') {
      offer.status = 'Rejected';
      await offer.save();

      return res.status(200).json({
        success: true,
        message: 'Offer rejected.',
        offer,
      });
    }

    // ───────────── ACCEPT ─────────────
    if (status === 'Accepted') {

      if (batch.status === 'Sold') {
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
      batch.status = 'Sold';
      await batch.save();

      // Reject all other pending offers for this batch
      await Offer.updateMany(
        {
          batch: batch._id,
          status: 'Pending',
          _id: { $ne: offer._id },
        },
        { status: 'Rejected' }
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

      // 🧾 Generate PDF Certificate
      const pdfUrl = await generateTransactionPDF(transaction);

      transaction.certificateUrl = pdfUrl;
      await transaction.save();

      // Update offer status
      offer.status = 'Accepted';
      await offer.save();

      return res.status(200).json({
        success: true,
        message: 'Offer accepted. Transaction completed.',
        offer,
        transaction,
      });
    }

  } catch (error) {
    console.error('Respond Offer Error:', error);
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

    if (!batch || batch.status === 'Sold') {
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
        status: 'Pending',
      },
      { status: 'Rejected' }
    );

    const newOffer = await Offer.create({
      connection: connectionId,
      batch: batchId,
      proposedBy: req.user._id,
      price,
      isCounter: true,
    });

    res.status(201).json({
      success: true,
      message: 'Counter offer placed.',
      offer: newOffer,
    });

  } catch (error) {
    console.error('Counter Offer Error:', error);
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