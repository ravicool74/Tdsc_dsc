import mongoose from 'mongoose';
import {
  APPLICATION_MODES,
  APPLICATION_STATUSES,
  PRODUCT_OPTIONS,
} from '../utils/constants.js';

const applicationSchema = new mongoose.Schema(
  {
    applicationId: { type: String, required: true, unique: true, index: true },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    applicationMode: {
      type: String,
      enum: APPLICATION_MODES,
      required: true,
      index: true,
    },
    // Product Selection Snapshot
    selection: {
      userType: { type: String, enum: PRODUCT_OPTIONS.userTypes, default: 'Individual' },
      certificateClass: { type: String, enum: PRODUCT_OPTIONS.certificateClasses, default: 'Class III' },
      certificateType: { type: String, enum: PRODUCT_OPTIONS.certificateTypes, default: 'Signing' },
      validity: { type: String, enum: PRODUCT_OPTIONS.validities, default: '2 Years' },
      tokenType: { type: String, enum: PRODUCT_OPTIONS.tokenTypes, default: 'Crypto Token' },
      assistedService: { type: String, enum: PRODUCT_OPTIONS.assistedServices, default: 'Not Required' },
      ekycType: { type: String, enum: PRODUCT_OPTIONS.ekycTypes, default: 'PAN Based' },
      bpCodeAvailable: { type: String, enum: PRODUCT_OPTIONS.bpCodeOptions, default: 'No' },
    },
    // PAN Based & Applicant Details
    applicantDetails: {
      nameAsPerPan: { type: String, trim: true, default: '' },
      gender: { type: String, enum: ['Male', 'Female', 'Other', ''], default: '' },
      dateOfBirth: { type: String, trim: true, default: '' },
      panNumber: { type: String, uppercase: true, trim: true, default: '', index: true },
      emailId: { type: String, lowercase: true, trim: true, default: '' },
      mobileNumber: { type: String, trim: true, default: '' },
      ekycId: { type: String, trim: true, default: '' },
      // Security: Never store plain-text eKYC PIN or OTPs
      ekycPinProvided: { type: Boolean, default: false },
      bpCode: { type: String, trim: true, default: '' },
      bpCodeAvailable: { type: Boolean, default: false },
      fullAddress: { type: String, trim: true, default: '' },
      pinCode: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
    },
    // Aadhaar Compliance-Safe Metadata (No OTP, No plain share code, No raw biometrics)
    aadhaarVerificationMeta: {
      method: {
        type: String,
        enum: ['OFFLINE_XML', 'OTP', 'BIOMETRIC', 'NONE'],
        default: 'NONE',
      },
      maskedAadhaarOrVid: { type: String, default: '' },
      encryptedReferenceHash: { type: String, select: false, default: '' },
      language: { type: String, default: 'English' },
      consentGiven: { type: Boolean, default: false },
      consentTimestamp: { type: Date, default: null },
      integrationConfigured: { type: Boolean, default: false },
      verificationStatus: {
        type: String,
        enum: ['NOT_REQUIRED', 'INTEGRATION_NOT_CONFIGURED', 'PENDING', 'VERIFIED', 'FAILED'],
        default: 'NOT_REQUIRED',
      },
      rdDeviceStatus: { type: String, default: 'Not Configured' },
      remarks: { type: String, default: '' },
    },
    // Pricing Snapshot at Application Time
    pricing: {
      certificatePrice: { type: Number, default: 0, min: 0 },
      tokenPrice: { type: Number, default: 0, min: 0 },
      assistedServicePrice: { type: Number, default: 0, min: 0 },
      subtotal: { type: Number, default: 0, min: 0 },
      gstRate: { type: Number, default: 18, min: 0 },
      gstAmount: { type: Number, default: 0, min: 0 },
      discount: { type: Number, default: 0, min: 0 },
      totalAmount: { type: Number, default: 0, min: 0 },
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Draft',
      index: true,
    },
    assignedEmployeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
      index: true,
    },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedAt: { type: Date, default: null },
    providerWorkflow: {
      providerName: { type: String, default: 'ProDigiSign' },
      submissionMode: {
        type: String,
        enum: ['MANUAL_WORKFLOW', 'API_INTEGRATED'],
        default: 'MANUAL_WORKFLOW',
      },
      providerReferenceId: { type: String, trim: true, default: '', index: true },
      providerStatus: { type: String, default: 'Pending Internal Readiness' },
      submittedToProviderAt: { type: Date, default: null },
      lastSyncedAt: { type: Date, default: null },
      syncError: { type: String, default: '' },
    },
    remarks: { type: String, default: '' },
    submittedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    collection: 'applications',
    timestamps: true,
  }
);

applicationSchema.index({ createdAt: -1, status: 1 });
applicationSchema.index({
  applicationId: 'text',
  'applicantDetails.nameAsPerPan': 'text',
  'applicantDetails.panNumber': 'text',
  'applicantDetails.mobileNumber': 'text',
  'providerWorkflow.providerReferenceId': 'text',
});

const Application = mongoose.model('Application', applicationSchema);
export default Application;
