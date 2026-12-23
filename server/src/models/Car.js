import mongoose from 'mongoose';
import { sourcedFieldSchema } from './Engine.js';

const licensedPhotoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    pageUrl: { type: String, required: true },
    alt: { type: String, required: true },
    author: { type: String, required: true },
    license: { type: String, required: true },
    licenseUrl: { type: String, default: '' },
    aspectRatio: { type: String, default: '16/9' },
    dominantColor: { type: String, default: '#111318' },
  },
  { _id: false }
);

const carSchema = new mongoose.Schema(
  {
    make: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    generation: { type: String, required: true, trim: true },
    variant: { type: String, default: '', trim: true },
    makeSlug: { type: String, required: true, lowercase: true, trim: true },
    modelSlug: { type: String, required: true, lowercase: true, trim: true },
    generationSlug: { type: String, required: true, lowercase: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },

    primaryChassisCode: { type: String, default: null, trim: true },
    chassisCodes: { type: [String], default: [] },
    normalizedCodes: { type: [String], default: [] },

    bodyType: { type: String, required: true, trim: true },
    years: {
      start: { type: Number, required: true },
      end: { type: Number, default: null },
    },
    region: { type: String, default: 'Global', trim: true },
    level: {
      type: String,
      enum: ['basic', 'verified'],
      default: 'basic',
    },
    importSource: {
      provider: { type: String, default: 'manual-verified' },
      externalId: { type: String, default: '' },
      sourceId: { type: String, default: '' },
      importedAt: { type: Date, default: Date.now },
    },

    powertrainType: {
      type: String,
      enum: ['ICE', 'Hybrid', 'EV', 'Unknown'],
      default: 'Unknown',
    },
    engineCode: { type: String, default: null, trim: true },
    engineRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Engine',
      default: null,
    },

    drivetrain: { type: sourcedFieldSchema, default: () => ({ value: null }) },
    transmission: { type: sourcedFieldSchema, default: () => ({ value: null }) },

    specs: {
      power: { type: sourcedFieldSchema, default: () => ({ value: null }) },
      torque: { type: sourcedFieldSchema, default: () => ({ value: null }) },
      weightKg: { type: sourcedFieldSchema, default: () => ({ value: null }) },
      zeroTo100Sec: { type: sourcedFieldSchema, default: () => ({ value: null }) },
      topSpeedKmh: { type: sourcedFieldSchema, default: () => ({ value: null }) },
      lengthMm: { type: sourcedFieldSchema, default: () => ({ value: null }) },
      widthMm: { type: sourcedFieldSchema, default: () => ({ value: null }) },
      heightMm: { type: sourcedFieldSchema, default: () => ({ value: null }) },
      wheelbaseMm: { type: sourcedFieldSchema, default: () => ({ value: null }) },
      batteryKwh: { type: sourcedFieldSchema, default: () => ({ value: null }) },
      chargingArchitecture: { type: sourcedFieldSchema, default: () => ({ value: null }) },
    },

    marketNotes: { type: [String], default: [] },
    photos: { type: [licensedPhotoSchema], default: [] },
  },
  { timestamps: true }
);

carSchema.index({ makeSlug: 1, modelSlug: 1, generationSlug: 1 }, { unique: true });
carSchema.index({ normalizedCodes: 1 });
carSchema.index({ level: 1 });
carSchema.index({ make: 1, model: 1 });
carSchema.index({ bodyType: 1 });
carSchema.index({ powertrainType: 1 });
carSchema.index({ makeSlug: 1, level: -1 });

export const Car = mongoose.model('Car', carSchema);
