import mongoose from 'mongoose';

const pageCanvasSchema = new mongoose.Schema({
  width: Number,
  height: Number,
  padding: {
    top: Number,
    right: Number,
    bottom: Number,
    left: Number,
  },
  pageSize: String,
  orientation: String,
}, { _id: false });

const templateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: '' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    visibility: { type: String, enum: ['private', 'public'], default: 'private' },
    pages: [
      {
        id: String,
        canvas: pageCanvasSchema,
        elements: mongoose.Schema.Types.Mixed,
      },
    ],
    globalVariables: mongoose.Schema.Types.Mixed,
    thumbnail: { type: String, default: null },
  },
  { timestamps: true }
);

templateSchema.index({ userId: 1 });
templateSchema.index({ visibility: 1 });

export const Template = mongoose.model('Template', templateSchema);
