// models/Offer.js

const mongoose = require('mongoose');
const { OFFER_STATUS } = require('../constants/status');

const offerSchema = new mongoose.Schema(
  {
    connection: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Connection',
      required: true,
    },

    batch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Batch',
      required: true,
    },

    proposedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: Object.values(OFFER_STATUS),
      default: OFFER_STATUS.PENDING,
    },

    isCounter: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Database indexes
offerSchema.index({ connection: 1, batch: 1, status: 1 });
offerSchema.index({ proposedBy: 1, status: 1 });

module.exports = mongoose.model('Offer', offerSchema);