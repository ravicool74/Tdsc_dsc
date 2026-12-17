import mongoose from 'mongoose';

const providerSyncLogSchema = new mongoose.Schema(
  {
    providerCode: { type: String, required: true, default: 'PRODIGISIGN', index: true },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    action: {
      type: String,
      enum: ['SUBMIT', 'STATUS_SYNC', 'MANUAL_REFERENCE_ENTRY', 'RETRY'],
      required: true,
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILED', 'RETRY_SCHEDULED', 'MANUAL_RECORDED', 'SKIPPED_NO_API'],
      required: true,
      index: true,
    },
    providerReferenceId: { type: String, default: '' },
    requestSummary: { type: mongoose.Schema.Types.Mixed, default: {} },
    responseSummary: { type: mongoose.Schema.Types.Mixed, default: {} },
    errorMessage: { type: String, default: '' },
    retryCount: { type: Number, default: 0 },
    nextRetryAt: { type: Date, default: null },
    triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    collection: 'provider_sync_logs',
    timestamps: true,
  }
);

const ProviderSyncLog = mongoose.model('ProviderSyncLog', providerSyncLogSchema);
export default ProviderSyncLog;
