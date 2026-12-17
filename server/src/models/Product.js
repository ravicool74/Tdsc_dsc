import mongoose from 'mongoose';
import { PRODUCT_OPTIONS } from '../utils/constants.js';

const productSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    userType: { type: String, enum: PRODUCT_OPTIONS.userTypes, required: true, index: true },
    certificateClass: {
      type: String,
      enum: PRODUCT_OPTIONS.certificateClasses,
      default: 'Class III',
      index: true,
    },
    certificateType: {
      type: String,
      enum: PRODUCT_OPTIONS.certificateTypes,
      required: true,
      index: true,
    },
    validity: { type: String, enum: PRODUCT_OPTIONS.validities, required: true, index: true },
    tokenType: { type: String, enum: PRODUCT_OPTIONS.tokenTypes, default: 'Not Required' },
    assistedService: {
      type: String,
      enum: PRODUCT_OPTIONS.assistedServices,
      default: 'Not Required',
    },
    ekycType: { type: String, enum: PRODUCT_OPTIONS.ekycTypes, default: 'PAN Based' },
    bpCodeAvailable: { type: String, enum: PRODUCT_OPTIONS.bpCodeOptions, default: 'No' },
    certificatePrice: { type: Number, required: true, min: 0 },
    tokenPrice: { type: Number, required: true, min: 0, default: 0 },
    assistedServicePrice: { type: Number, required: true, min: 0, default: 0 },
    gstRate: { type: Number, required: true, min: 0, max: 100, default: 18 },
    isActive: { type: Boolean, default: true, index: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    collection: 'products',
    timestamps: true,
  }
);

productSchema.index({
  userType: 1,
  certificateClass: 1,
  certificateType: 1,
  validity: 1,
  ekycType: 1,
});

const Product = mongoose.model('Product', productSchema);
export default Product;
