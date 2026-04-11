// models/Batch.js
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const { BATCH_STATUS } = require('../constants/status');

const batchSchema = new mongoose.Schema(
  {
    // Unique Human-Readable Batch ID
    batchId: {
      type: String,
      unique: true,
      default: () => `BATCH-${uuidv4().split('-')[0].toUpperCase()}`,
    },

    // Owner (Aggregator / Wholesaler)
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // 🔒 AI GENERATED DATA (IMMUTABLE CORE)
    aiData: {
      plasticType: {
        type: String,
        required: true,
        enum: ['PET', 'HDPE', 'PVC', 'LDPE', 'PP', 'PS', 'OTHER'],
      },
      grade: {
        type: String,
        required: true,
        enum: ['A', 'B', 'C'],
      },
      cleanliness: {
        type: String,
        required: true,
        enum: ['Clean', 'Slightly Contaminated', 'Heavily Contaminated'],
      },
      contamination: {
        type: Number,
        required: true,
        min: 0,
        max: 100,
      },
      verificationHash: {
        type: String,
        required: true,
      },
      analyzedAt: {
        type: Date,
        default: Date.now,
      },
    },

    // ⚖️ USER INPUT (MANDATORY WITH PROOF)
    weight: {
      value: {
        type: Number,
        required: [true, 'Weight is required'],
        min: [0.1, 'Weight must be at least 0.1 kg'],
      },
      unit: {
        type: String,
        default: 'kg',
      },
      proofImage: {
        type: String,
        required: [true, 'Weight proof image is required'],
      },
    },

    // 🔗 QR Identity (CRITICAL FOR SYSTEM)
    qrCodeHash: {
      type: String,
      required: true,
      unique: true,
    },

    // 📦 Batch Lifecycle
    status: {
      type: String,
      enum: Object.values(BATCH_STATUS),
      default: BATCH_STATUS.HOLD,
    },

    // 🧩 Batch Splitting Support
    isSplit: {
      type: Boolean,
      default: false,
    },

    parentBatch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Batch',
      default: null,
    },

    // 🖼️ Additional Images (Optional)
    images: [
      {
        url: String,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // 📍 Location (Optional but useful for scaling)
    location: {
      city: String,
      state: String,
      country: {
        type: String,
        default: 'India',
      },
    },

    // 📝 Notes (Optional)
    notes: {
      type: String,
      maxlength: 500,
    },

    // ⛓️ Blockchain Reference (Future Use)
    blockchainTxHash: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);


// 🔒 Prevent AI data modification after creation
batchSchema.pre('save', function (next) {
  if (!this.isNew && this.isModified('aiData')) {
    return next(
      new Error('AI-generated data is immutable and cannot be modified.')
    );
  }
  next();
});

// Database indexes
batchSchema.index({ owner: 1, status: 1 });
batchSchema.index({ status: 1, 'aiData.plasticType': 1, 'aiData.grade': 1 });
batchSchema.index({ createdAt: -1 });


module.exports = mongoose.model('Batch', batchSchema);