import mongoose from 'mongoose';

const providerIntegrationSchema = new mongoose.Schema(
  {
    providerCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    providerName: { type: String, required: true, trim: true },
    mode: {
      type: String,
      enum: ['MANUAL_WORKFLOW', 'API_SANDBOX', 'API_PRODUCTION'],
      default: 'MANUAL_WORKFLOW',
    },
    apiEnabled: { type: Boolean, default: false },
    apiBaseUrl: { type: String, default: '' },
    // Encrypted secret metadata only; actual secrets loaded from environment variables in runtime
    hasEnvCredentials: { type: Boolean, default: false },
    encryptedConfigNote: { type: String, select: false, default: '' },
    retryMaxAttempts: { type: Number, default: 3, min: 1, max: 10 },
    retryBackoffSeconds: { type: Number, default: 60, min: 10 },
    documentationStatus: {
      type: String,
      default: 'Official API documentation & credentials require authorized partner onboarding.',
    },
    lastSyncAttemptAt: { type: Date, default: null },
    lastHealthStatus: { type: String, default: 'Manual Workflow Active (API Not Configured)' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    collection: 'provider_integrations',
    timestamps: true,
  }
);

const ProviderIntegration = mongoose.model('ProviderIntegration', providerIntegrationSchema);
export default ProviderIntegration;
