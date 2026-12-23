import mongoose from 'mongoose';

const sourceSchema = new mongoose.Schema(
  {
    sourceId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    publisher: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    dateAccessed: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['official', 'published', 'community'],
      required: true,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

export const Source = mongoose.model('Source', sourceSchema);
