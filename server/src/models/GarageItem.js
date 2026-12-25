import mongoose from 'mongoose';

export const GARAGE_STATUSES = ['owned', 'previous', 'dream', 'saved'];

const garageItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    carSlug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    status: {
      type: String,
      enum: GARAGE_STATUSES,
      default: 'saved',
    },
    nickname: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    ownershipYears: {
      type: String,
      default: '',
      trim: true,
      maxlength: 30,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

garageItemSchema.index({ userId: 1, carSlug: 1 }, { unique: true });

export const GarageItem = mongoose.model('GarageItem', garageItemSchema);
