import mongoose from 'mongoose';
import { PAYMENT_MODES, PAYMENT_STATUSES } from '../utils/constants.js';

const paymentSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, required: true, unique: true, index: true },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    applicationFee: { type: Number, required: true, min: 0 },
    tokenFee: { type: Number, default: 0, min: 0 },
    assistedServiceFee: { type: Number, default: 0, min: 0 },
    gstRate: { type: Number, default: 18, min: 0 },
    gstAmount: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, required: true, min: 0 },
    balanceAmount: { type: Number, required: true, min: 0 },
    paymentMode: {
      type: String,
      enum: PAYMENT_MODES,
      required: true,
      index: true,
    },
    paymentDate: { type: Date, default: Date.now, index: true },
    transactionReference: { type: String, trim: true, default: '' },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      required: true,
      index: true,
    },
    remarks: { type: String, default: '' },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    collection: 'payments',
    timestamps: true,
  }
);

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
