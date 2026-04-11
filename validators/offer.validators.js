// validators/offer.validators.js

const { z } = require('zod');

const createOfferSchema = z.object({
  connectionId: z.string().min(1, 'Connection ID is required'),
  batchId: z.string().min(1, 'Batch ID is required'),
  price: z.number().min(0, 'Price must be 0 or greater'),
});

const counterOfferSchema = z.object({
  connectionId: z.string().min(1, 'Connection ID is required'),
  batchId: z.string().min(1, 'Batch ID is required'),
  price: z.number().min(0, 'Price must be 0 or greater'),
});

module.exports = { createOfferSchema, counterOfferSchema };
