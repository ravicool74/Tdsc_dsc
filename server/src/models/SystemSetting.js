import mongoose from 'mongoose';

const systemSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'global' },
    companyName: { type: String, default: 'TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED' },
    projectName: { type: String, default: 'TRIVENI DSC Application Management System' },
    supportEmail: { type: String, default: 'support@trivenidsc.com' },
    supportPhone: { type: String, default: '+91-9876543210' },
    companyAddress: { type: String, default: 'India' },
    companyGstin: { type: String, default: '' },
    mainWebsiteUrl: { type: String, default: 'https://www.trivenidsc.com' },
    portalUrl: { type: String, default: 'https://apply.trivenidsc.com' },
    duplicateChecks: {
      checkPan: { type: Boolean, default: true },
      checkMobile: { type: Boolean, default: true },
      checkEmail: { type: Boolean, default: false },
    },
    uploadLimits: {
      maxFileSizeMb: { type: Number, default: 5, min: 1, max: 25 },
      allowedFormats: {
        type: [String],
        default: ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'],
      },
    },
    pricingDefaults: {
      defaultGstRate: { type: Number, default: 18, min: 0, max: 100 },
    },
    integrations: {
      uidaiOfflineConfigured: { type: Boolean, default: false },
      uidaiOtpConfigured: { type: Boolean, default: false },
      uidaiBioRdConfigured: { type: Boolean, default: false },
      prodigiSignApiConfigured: { type: Boolean, default: false },
    },
    backupPolicy: {
      atlasAutomatedBackups: { type: Boolean, default: true },
      retentionDays: { type: Number, default: 30 },
      lastExportedAt: { type: Date, default: null },
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    collection: 'system_settings',
    timestamps: true,
  }
);

const SystemSetting = mongoose.model('SystemSetting', systemSettingSchema);
export default SystemSetting;
