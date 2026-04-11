// models/Connection.js

const mongoose = require('mongoose');
const { CONNECTION_STATUS } = require('../constants/status');

const connectionSchema = new mongoose.Schema(
  {
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // 🔁 Who initiated the request (useful for UI & logic)
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    status: {
      type: String,
      enum: Object.values(CONNECTION_STATUS),
      default: CONNECTION_STATUS.PENDING,
    },

    acceptedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);


// 🔐 Prevent duplicate AND reverse duplicate connections
connectionSchema.index(
  { requester: 1, recipient: 1 },
  { unique: true }
);

// 🚨 Prevent reverse duplicates (A→B and B→A)
connectionSchema.pre('save', async function (next) {
  const existingConnection = await mongoose.models.Connection.findOne({
    $or: [
      { requester: this.requester, recipient: this.recipient },
      { requester: this.recipient, recipient: this.requester },
    ],
  });

  if (existingConnection) {
    return next(new Error('Connection already exists between these users.'));
  }

  next();
});


module.exports = mongoose.model('Connection', connectionSchema);