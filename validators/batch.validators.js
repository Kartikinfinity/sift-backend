// validators/batch.validators.js

const { z } = require('zod');

const createBatchSchema = z.object({
  aiData: z.object({
    plasticType: z.enum(['PET', 'HDPE', 'PVC', 'LDPE', 'PP', 'PS', 'OTHER'], {
      errorMap: () => ({ message: 'Invalid plastic type' }),
    }),
    grade: z.enum(['A', 'B', 'C'], {
      errorMap: () => ({ message: 'Grade must be A, B, or C' }),
    }),
    cleanliness: z.string(),
    contamination: z.number().min(0).max(100),
    verificationHash: z.string().min(1, 'Verification hash is required'),
  }),
  weight: z.object({
    value: z.number().min(0.1, 'Weight must be at least 0.1'),
    unit: z.string().optional(),
    proofImage: z.string().min(1, 'Proof image is required'),
  }),
  location: z.object({
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
  }).optional(),
  notes: z.string().max(500, 'Notes must be 500 characters or less').optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(['Hold', 'Ready', 'Sold', 'Cancelled'], {
    errorMap: () => ({ message: 'Status must be Hold, Ready, Sold, or Cancelled' }),
  }),
});

module.exports = { createBatchSchema, updateStatusSchema };
