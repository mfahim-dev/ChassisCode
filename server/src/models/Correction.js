import mongoose from 'mongoose';

const correctionSchema = new mongoose.Schema(
  {
    carRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Car',
      default: null,
    },
    carSlug: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
    },
    missingCarProposal: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    field: {
      type: String,
      required: true,
      trim: true,
    },
    proposedValue: {
      type: String,
      required: true,
      trim: true,
    },
    sourceUrl: {
      type: String,
      required: true,
      trim: true,
    },
    sourceTitle: {
      type: String,
      default: '',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

correctionSchema.index({ status: 1, createdAt: -1 });

export const Correction = mongoose.model('Correction', correctionSchema);
