// constants/status.js

const BATCH_STATUS = Object.freeze({
  HOLD: 'Hold',
  READY: 'Ready',
  SOLD: 'Sold',
  CANCELLED: 'Cancelled',
});

const CONNECTION_STATUS = Object.freeze({
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
});

const OFFER_STATUS = Object.freeze({
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
});

module.exports = { BATCH_STATUS, CONNECTION_STATUS, OFFER_STATUS };
