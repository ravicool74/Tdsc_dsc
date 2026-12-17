import mongoose from 'mongoose';
import { DOCUMENT_CATEGORIES } from '../utils/constants.js';

const documentSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      default: null,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: DOCUMENT_CATEGORIES,
      required: true,
      index: true,
    },
    originalName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true, min: 1 },
    storageProvider: { type: String, enum: ['local', 's3', 'r2', 'cloudinary'], default: 'local' },
    storageKey: { type: String, required: true },
    fileUrl: { type: String, required: true },
    checksumSha256: { type: String, default: '' },
    verificationStatus: {
      type: String,
      enum: ['Pending', 'Verified', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    verificationRemarks: { type: String, default: '' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    version: { type: Number, default: 1 },
    isReplaced: { type: Boolean, default: false },
    replacedByDocumentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', default: null },
  },
  {
    collection: 'documents',
    timestamps: true,
  }
);

const Document = mongoose.model('Document', documentSchema);
export default Document;
