import mongoose from 'mongoose';
import { CUSTOMER_TYPES } from '../utils/constants.js';

const customerSchema = new mongoose.Schema(
  {
    customerId: { type: String, required: true, unique: true, index: true },
    customerName: { type: String, required: true, trim: true, maxlength: 140, index: true },
    fatherOrHusbandName: { type: String, trim: true, maxlength: 140, default: '' },
    mobileNumber: {
      type: String,
      required: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Valid 10-digit Indian mobile number required'],
      index: true,
    },
    alternateMobileNumber: { type: String, trim: true, default: '' },
    emailId: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    panNumber: {
      type: String,
      uppercase: true,
      trim: true,
      sparse: true,
      index: true,
    },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    district: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    pinCode: { type: String, trim: true, default: '' },
    customerType: {
      type: String,
      enum: CUSTOMER_TYPES,
      default: 'Individual',
      index: true,
    },
    registrationDate: { type: Date, default: Date.now },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isActive: { type: Boolean, default: true },
    notes: { type: String, default: '' },
  },
  {
    collection: 'customers',
    timestamps: true,
  }
);

customerSchema.index({ customerName: 'text', customerId: 'text', mobileNumber: 'text', panNumber: 'text', emailId: 'text' });

const Customer = mongoose.model('Customer', customerSchema);
export default Customer;
