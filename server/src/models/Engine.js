import mongoose from 'mongoose';

export const sourcedFieldSchema = new mongoose.Schema(
  {
    value: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    unit: {
      type: String,
      default: undefined,
    },
    sourceId: {
      type: String,
      default: undefined,
    },
    confidence: {
      type: String,
      enum: ['official', 'published', 'community'],
      default: undefined,
    },
    market: {
      type: String,
      default: undefined,
    },
    notes: {
      type: String,
      default: undefined,
    },
  },
  { _id: false }
);

export const licensedPhotoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    pageUrl: { type: String, required: true },
    sourceName: { type: String, default: 'Wikimedia Commons', trim: true },
    alt: { type: String, required: true },
    author: { type: String, required: true },
    license: { type: String, required: true },
    licenseUrl: { type: String, default: '' },
    attributionRequired: { type: Boolean, default: true },
    category: {
      type: String,
      enum: ['hero', 'identity', 'exterior', 'interior', 'engine', 'diagram', 'community'],
      default: 'identity',
    },
    verificationStatus: {
      type: String,
      enum: ['verified', 'pending', 'unverified'],
      default: 'verified',
    },
    focalPoint: { type: String, default: '50% 58%' },
    aspectRatio: { type: String, default: '16/10' },
    dominantColor: { type: String, default: '#0B2F55' },
  },
  { _id: false }
);

const engineSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    normalizedCode: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    maker: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    configuration: {
      type: String,
      required: true,
      trim: true,
    },
    displacementCc: {
      type: sourcedFieldSchema,
      default: () => ({ value: null }),
    },
    aspiration: {
      type: sourcedFieldSchema,
      default: () => ({ value: null }),
    },
    power: {
      type: sourcedFieldSchema,
      default: () => ({ value: null }),
    },
    torque: {
      type: sourcedFieldSchema,
      default: () => ({ value: null }),
    },
    compressionRatio: {
      type: sourcedFieldSchema,
      default: () => ({ value: null }),
    },
    redlineRpm: {
      type: sourcedFieldSchema,
      default: () => ({ value: null }),
    },
    notes: {
      type: String,
      default: '',
    },
    sourceIds: {
      type: [String],
      default: [],
    },
    photos: {
      type: [licensedPhotoSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const Engine = mongoose.model('Engine', engineSchema);
