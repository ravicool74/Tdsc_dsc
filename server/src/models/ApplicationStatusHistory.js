import mongoose from 'mongoose';
import { ALL_ROLES, APPLICATION_STATUSES } from '../utils/constants.js';

const applicationStatusHistorySchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    previousStatus: { type: String, enum: [...APPLICATION_STATUSES, ''], default: '' },
    newStatus: { type: String, enum: APPLICATION_STATUSES, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedByRole: { type: String, enum: ALL_ROLES, required: true },
    updatedByName: { type: String, default: '' },
    remarks: { type: String, default: '' },
    changedAt: { type: Date, default: Date.now, index: true },
  },
  {
    collection: 'application_status_history',
    timestamps: true,
  }
);

const ApplicationStatusHistory = mongoose.model(
  'ApplicationStatusHistory',
  applicationStatusHistorySchema
);
export default ApplicationStatusHistory;
