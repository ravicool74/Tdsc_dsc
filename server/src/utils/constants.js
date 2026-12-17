export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MANAGER: 'manager',
  EMPLOYEE: 'employee',
  CUSTOMER: 'customer',
};

export const ALL_ROLES = Object.values(ROLES);
export const STAFF_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE];
export const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN];

export const APPLICATION_STATUSES = [
  'Draft',
  'Submitted',
  'Pending Document Verification',
  'Document Verified',
  'Pending Admin Approval',
  'Ready for Submission',
  'Submitted to Provider',
  'Provider Processing',
  'Approved',
  'Rejected',
  'Completed',
  'Cancelled',
];

export const APPLICATION_MODES = ['PAN_BASED', 'AADHAAR_OFFLINE', 'AADHAAR_OTP', 'AADHAAR_BIO'];

export const DOCUMENT_CATEGORIES = [
  'PAN Card',
  'Aadhaar Proof',
  'Address Proof',
  'Identity Proof',
  'Photograph',
  'DSC Application',
  'Payment Receipt',
  'Aadhaar Offline XML',
  'Other Documents',
];

export const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Online Payment'];
export const PAYMENT_STATUSES = ['Pending', 'Partial', 'Paid', 'Refunded'];

export const CUSTOMER_TYPES = [
  'Individual',
  'Foreign Individual',
  'Organization',
  'Foreign Organization',
];

export const PRODUCT_OPTIONS = {
  userTypes: ['Individual', 'Foreign Individual', 'Organization', 'Foreign Organization'],
  certificateClasses: ['Class III'],
  certificateTypes: ['Signing', 'Signing & Encryption', 'Encryption'],
  validities: ['1 Year', '2 Years', '3 Years'],
  tokenTypes: ['Not Required', 'Crypto Token'],
  assistedServices: ['Not Required', 'Mini', 'Assisted', 'Pro', 'Pro Plus'],
  ekycTypes: ['Aadhaar Online', 'Aadhaar Offline', 'PAN Based'],
  bpCodeOptions: ['Yes', 'No'],
};

/**
 * Role-based permitted status transitions
 */
export const STATUS_TRANSITIONS = {
  Draft: ['Submitted', 'Cancelled'],
  Submitted: ['Pending Document Verification', 'Rejected', 'Cancelled'],
  'Pending Document Verification': ['Document Verified', 'Rejected', 'Cancelled'],
  'Document Verified': ['Pending Admin Approval', 'Ready for Submission', 'Rejected'],
  'Pending Admin Approval': ['Ready for Submission', 'Approved', 'Rejected', 'Cancelled'],
  'Ready for Submission': ['Submitted to Provider', 'Rejected', 'Cancelled'],
  'Submitted to Provider': ['Provider Processing', 'Approved', 'Rejected'],
  'Provider Processing': ['Approved', 'Rejected', 'Completed'],
  Approved: ['Completed', 'Rejected'],
  Rejected: ['Pending Document Verification', 'Draft'],
  Completed: [],
  Cancelled: [],
};

export const ROLE_STATUS_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: APPLICATION_STATUSES,
  [ROLES.ADMIN]: APPLICATION_STATUSES,
  [ROLES.MANAGER]: [
    'Pending Document Verification',
    'Document Verified',
    'Pending Admin Approval',
    'Ready for Submission',
    'Approved',
    'Rejected',
    'Completed',
  ],
  [ROLES.EMPLOYEE]: [
    'Submitted',
    'Pending Document Verification',
    'Document Verified',
    'Pending Admin Approval',
    'Submitted to Provider',
    'Provider Processing',
    'Completed',
  ],
  [ROLES.CUSTOMER]: ['Draft', 'Submitted', 'Cancelled'],
};
