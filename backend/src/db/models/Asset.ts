import mongoose from 'mongoose';

const assetSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    type: { type: String, enum: ['image', 'font'], required: true },
    mimeType: { type: String, required: true },
    path: { type: String, required: true },
  },
  { timestamps: true }
);

assetSchema.index({ userId: 1 });

export const Asset = mongoose.model('Asset', assetSchema);
