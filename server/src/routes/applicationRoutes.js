import express from 'express';
import { z } from 'zod';
import Application from '../models/Application.js';
import Customer from '../models/Customer.js';
import Employee from '../models/Employee.js';
import Product from '../models/Product.js';
import Document from '../models/Document.js';
import Payment from '../models/Payment.js';
import SystemSetting from '../models/SystemSetting.js';
import ApplicationStatusHistory from '../models/ApplicationStatusHistory.js';
import { getNextSequence } from '../models/Counter.js';
import {
  APPLICATION_MODES,
  APPLICATION_STATUSES,
  PRODUCT_OPTIONS,
  ROLE_STATUS_PERMISSIONS,
  ROLES,
  STAFF_ROLES,
  STATUS_TRANSITIONS,
} from '../utils/constants.js';
import { env } from '../config/env.js';
import { encryptText, maskSensitiveValue } from '../utils/crypto.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { recordAuditLog } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';

const router = express.Router();

const createApplicationSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  productId: z.string().nullable().optional(),
  applicationMode: z.enum(APPLICATION_MODES),
  action: z.enum(['DRAFT', 'SUBMIT']).default('DRAFT'),
  selection: z
    .object({
      userType: z.enum(PRODUCT_OPTIONS.userTypes).default('Individual'),
      certificateClass: z.enum(PRODUCT_OPTIONS.certificateClasses).default('Class III'),
      certificateType: z.enum(PRODUCT_OPTIONS.certificateTypes).default('Signing'),
      validity: z.enum(PRODUCT_OPTIONS.validities).default('2 Years'),
      tokenType: z.enum(PRODUCT_OPTIONS.tokenTypes).default('Crypto Token'),
      assistedService: z.enum(PRODUCT_OPTIONS.assistedServices).default('Not Required'),
      ekycType: z.enum(PRODUCT_OPTIONS.ekycTypes).default('PAN Based'),
      bpCodeAvailable: z.enum(PRODUCT_OPTIONS.bpCodeOptions).default('No'),
    })
    .optional(),
  applicantDetails: z
    .object({
      nameAsPerPan: z.string().trim().optional().default(''),
      gender: z.enum(['Male', 'Female', 'Other', '']).optional().default(''),
      dateOfBirth: z.string().trim().optional().default(''),
      panNumber: z.string().trim().toUpperCase().optional().default(''),
      emailId: z.string().trim().optional().default(''),
      mobileNumber: z.string().trim().optional().default(''),
      ekycId: z.string().trim().optional().default(''),
      // Transient indicator only — never persisted in plain text
      ekycPin: z.string().optional().default(''),
      bpCode: z.string().trim().optional().default(''),
      bpCodeAvailable: z.boolean().optional().default(false),
      fullAddress: z.string().trim().optional().default(''),
      pinCode: z.string().trim().optional().default(''),
      city: z.string().trim().optional().default(''),
      state: z.string().trim().optional().default(''),
    })
    .optional(),
  aadhaarRequest: z
    .object({
      method: z.enum(['OFFLINE_XML', 'OTP', 'BIOMETRIC', 'NONE']).default('NONE'),
      aadhaarOrVid: z.string().trim().optional().default(''),
      language: z.string().trim().optional().default('English'),
      consentGiven: z.boolean().optional().default(false),
    })
    .optional(),
  pricing: z
    .object({
      certificatePrice: z.number().min(0).default(0),
      tokenPrice: z.number().min(0).default(0),
      assistedServicePrice: z.number().min(0).default(0),
      gstRate: z.number().min(0).max(100).default(18),
      discount: z.number().min(0).default(0),
    })
    .optional(),
  remarks: z.string().trim().max(1000).optional().default(''),
});

const validatePanSubmissionFields = (details = {}) => {
  const missing = [];
  if (!details.nameAsPerPan) missing.push('Name as per PAN');
  if (!details.gender) missing.push('Gender');
  if (!details.dateOfBirth) missing.push('Date of Birth');
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(details.panNumber || '')) missing.push('Valid PAN Number');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.emailId || '')) missing.push('Valid Email ID');
  if (!/^[6-9]\d{9}$/.test(details.mobileNumber || '')) missing.push('Valid 10-digit Mobile Number');
  if (!details.fullAddress) missing.push('Full Address');
  if (!/^\d{6}$/.test(details.pinCode || '')) missing.push('Valid 6-digit PIN Code');
  if (!details.city) missing.push('City');
  if (!details.state) missing.push('State');
  return missing;
};

router.use(authenticate);

// Check UIDAI / RD Service integration readiness (never fakes verification)
router.get(
  '/aadhaar/integration-status',
  asyncHandler(async (req, res) => {
    const settings = await SystemSetting.findOne({ key: 'global' });
    const uidaiOffline = Boolean(env.uidaiAuthEnabled && settings?.integrations?.uidaiOfflineConfigured);
    const uidaiOtp = Boolean(env.uidaiAuthEnabled && settings?.integrations?.uidaiOtpConfigured);
    const uidaiBio = Boolean(
      env.uidaiAuthEnabled && env.rdServiceEndpoint && settings?.integrations?.uidaiBioRdConfigured
    );

    res.json({
      success: true,
      data: {
        uidaiAuthEnabled: env.uidaiAuthEnabled,
        offlineXml: {
          configured: uidaiOffline,
          statusText: uidaiOffline
            ? 'Authorized UIDAI Offline XML Configured'
            : 'Verification Integration Not Configured',
        },
        otp: {
          configured: uidaiOtp,
          statusText: uidaiOtp
            ? 'Authorized UIDAI OTP AUA Configured'
            : 'Verification Integration Not Configured',
        },
        biometric: {
          configured: uidaiBio,
          rdDeviceStatus: uidaiBio ? 'RD Service Ready' : 'Not Configured',
          statusText: uidaiBio
            ? 'Authorized UIDAI Registered Device (RD) Service Configured'
            : 'Verification Integration Not Configured',
        },
      },
    });
  })
);

// Safe Aadhaar verification endpoint (rejects/blocks fake attempts when unconfigured)
router.post(
  '/aadhaar/initiate',
  asyncHandler(async (req, res) => {
    const { method, consentGiven } = req.body || {};
    if (!consentGiven) {
      throw new ApiError(400, 'Customer explicit Aadhaar consent is mandatory.');
    }

    const settings = await SystemSetting.findOne({ key: 'global' });
    const isConfigured =
      env.uidaiAuthEnabled &&
      ((method === 'OFFLINE_XML' && settings?.integrations?.uidaiOfflineConfigured) ||
        (method === 'OTP' && settings?.integrations?.uidaiOtpConfigured) ||
        (method === 'BIOMETRIC' &&
          env.rdServiceEndpoint &&
          settings?.integrations?.uidaiBioRdConfigured));

    if (!isConfigured) {
      return res.status(503).json({
        success: false,
        code: 'INTEGRATION_NOT_CONFIGURED',
        message: 'Verification Integration Not Configured',
        details:
          'Authorized UIDAI AUA/KUA license or Registered Device (RD) Service integration is not configured in environment settings.',
      });
    }

    // Only reachable when real authorized UIDAI/RD integration is configured
    return res.json({
      success: true,
      message: 'Authorized UIDAI integration gateway ready.',
    });
  })
);

// List Applications (RBAC & filters)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const {
      status = '',
      applicationMode = '',
      assignedEmployeeId = '',
      customerId = '',
      search = '',
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};

    if (req.user.role === ROLES.CUSTOMER) {
      filter.customerId = req.user.customerRef;
    } else if (req.user.role === ROLES.EMPLOYEE && req.query.scope === 'mine') {
      filter.assignedEmployeeId = req.user.employeeRef;
    }

    if (status) filter.status = status;
    if (applicationMode) filter.applicationMode = applicationMode;
    if (assignedEmployeeId) filter.assignedEmployeeId = assignedEmployeeId;
    if (customerId && req.user.role !== ROLES.CUSTOMER) filter.customerId = customerId;

    if (search) {
      filter.$or = [
        { applicationId: { $regex: search, $options: 'i' } },
        { 'applicantDetails.nameAsPerPan': { $regex: search, $options: 'i' } },
        { 'applicantDetails.panNumber': { $regex: search, $options: 'i' } },
        { 'applicantDetails.mobileNumber': { $regex: search, $options: 'i' } },
        { 'providerWorkflow.providerReferenceId': { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [applications, total] = await Promise.all([
      Application.find(filter)
        .populate('customerId', 'customerId customerName mobileNumber emailId customerType')
        .populate('assignedEmployeeId', 'employeeCode fullName designation')
        .populate('productId', 'sku name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Application.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        applications,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit)),
        },
      },
    });
  })
);

// Create Application (Draft or Submit)
router.post(
  '/',
  validateBody(createApplicationSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body;
    const customer = await Customer.findById(payload.customerId);
    if (!customer) {
      throw new ApiError(404, 'Customer record not found.');
    }

    if (
      req.user.role === ROLES.CUSTOMER &&
      String(customer._id) !== String(req.user.customerRef) &&
      String(customer.userId) !== String(req.user._id)
    ) {
      throw new ApiError(403, 'Customers can only create applications for their own profile.');
    }

    if (payload.action === 'SUBMIT' && payload.applicationMode === 'PAN_BASED') {
      const missing = validatePanSubmissionFields(payload.applicantDetails);
      if (missing.length > 0) {
        throw new ApiError(400, `Missing/invalid fields for submission: ${missing.join(', ')}`, missing);
      }
    }

    if (payload.applicationMode.startsWith('AADHAAR_') && payload.action === 'SUBMIT') {
      if (!payload.aadhaarRequest?.consentGiven) {
        throw new ApiError(400, 'Customer Aadhaar consent checkbox is required.');
      }
    }

    // Calculate pricing snapshot safely from product or validated quote
    let product = null;
    if (payload.productId) {
      product = await Product.findById(payload.productId);
    }
    const certPrice = payload.pricing?.certificatePrice ?? product?.certificatePrice ?? 1650;
    const tokPrice =
      payload.selection?.tokenType === 'Not Required'
        ? 0
        : (payload.pricing?.tokenPrice ?? product?.tokenPrice ?? 500);
    const astPrice = payload.pricing?.assistedServicePrice ?? product?.assistedServicePrice ?? 0;
    const gstRate = payload.pricing?.gstRate ?? product?.gstRate ?? 18;
    const discount = payload.pricing?.discount ?? 0;
    const subtotal = Math.max(0, certPrice + tokPrice + astPrice - discount);
    const gstAmount = Math.round((subtotal * gstRate) / 100);
    const totalAmount = subtotal + gstAmount;

    const applicationId = await getNextSequence('TRV-DSC', 6);
    const initialStatus = payload.action === 'SUBMIT' ? 'Submitted' : 'Draft';

    // Strip eKYC PIN plaintext before saving; never store OTPs, PINs, or raw biometrics
    const { ekycPin, ...safeApplicantDetails } = payload.applicantDetails || {};

    let aadhaarVerificationMeta = { method: 'NONE', verificationStatus: 'NOT_REQUIRED' };
    if (payload.applicationMode.startsWith('AADHAAR_')) {
      const methodMap = {
        AADHAAR_OFFLINE: 'OFFLINE_XML',
        AADHAAR_OTP: 'OTP',
        AADHAAR_BIO: 'BIOMETRIC',
      };
      const rawId = payload.aadhaarRequest?.aadhaarOrVid || '';
      aadhaarVerificationMeta = {
        method: methodMap[payload.applicationMode],
        maskedAadhaarOrVid: rawId ? maskSensitiveValue(rawId, 4) : '',
        encryptedReferenceHash: rawId ? encryptText(rawId) : '',
        language: payload.aadhaarRequest?.language || 'English',
        consentGiven: Boolean(payload.aadhaarRequest?.consentGiven),
        consentTimestamp: payload.aadhaarRequest?.consentGiven ? new Date() : null,
        integrationConfigured: env.uidaiAuthEnabled,
        verificationStatus: env.uidaiAuthEnabled ? 'PENDING' : 'INTEGRATION_NOT_CONFIGURED',
        rdDeviceStatus: env.rdServiceEndpoint ? 'Configured' : 'Not Configured',
        remarks: env.uidaiAuthEnabled
          ? 'Awaiting authorized UIDAI verification'
          : 'Verification Integration Not Configured',
      };
    }

    const assignedEmployeeId =
      req.user.role === ROLES.EMPLOYEE && req.user.employeeRef ? req.user.employeeRef : null;

    const application = await Application.create({
      applicationId,
      customerId: customer._id,
      productId: product?._id || null,
      applicationMode: payload.applicationMode,
      selection: payload.selection,
      applicantDetails: {
        ...safeApplicantDetails,
        ekycPinProvided: Boolean(ekycPin),
      },
      aadhaarVerificationMeta,
      pricing: {
        certificatePrice: certPrice,
        tokenPrice: tokPrice,
        assistedServicePrice: astPrice,
        subtotal,
        gstRate,
        gstAmount,
        discount,
        totalAmount,
      },
      status: initialStatus,
      assignedEmployeeId,
      submittedAt: payload.action === 'SUBMIT' ? new Date() : null,
      remarks: payload.remarks || '',
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });

    await ApplicationStatusHistory.create({
      applicationId: application._id,
      previousStatus: '',
      newStatus: initialStatus,
      updatedBy: req.user._id,
      updatedByRole: req.user.role,
      updatedByName: req.user.name,
      remarks: payload.action === 'SUBMIT' ? 'Application submitted' : 'Saved as draft',
    });

    await recordAuditLog({
      user: req.user,
      action: payload.action === 'SUBMIT' ? 'APPLICATION_SUBMITTED' : 'APPLICATION_DRAFT_CREATED',
      resourceType: 'Application',
      resourceId: application._id,
      details: { applicationId, applicationMode: payload.applicationMode, status: initialStatus },
      req,
    });

    res.status(201).json({
      success: true,
      message:
        payload.action === 'SUBMIT'
          ? `Application ${applicationId} submitted successfully.`
          : `Draft ${applicationId} saved successfully.`,
      data: { application },
    });
  })
);

// Get Single Application Details + History + Docs + Payments
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const application = await Application.findById(req.params.id)
      .populate('customerId')
      .populate('assignedEmployeeId', 'employeeCode fullName designation mobileNumber email')
      .populate('productId');

    if (!application) {
      throw new ApiError(404, 'Application not found.');
    }

    if (
      req.user.role === ROLES.CUSTOMER &&
      String(application.customerId?._id) !== String(req.user.customerRef)
    ) {
      throw new ApiError(403, 'Access denied to this application.');
    }

    const [history, documents, payments] = await Promise.all([
      ApplicationStatusHistory.find({ applicationId: application._id }).sort({ changedAt: -1 }),
      Document.find({ applicationId: application._id, isReplaced: false }).sort({ createdAt: -1 }),
      Payment.find({ applicationId: application._id }).sort({ paymentDate: -1 }),
    ]);

    res.json({
      success: true,
      data: { application, history, documents, payments },
    });
  })
);

// Edit Draft / Submit Draft
router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const application = await Application.findById(req.params.id);
    if (!application) throw new ApiError(404, 'Application not found.');

    if (
      req.user.role === ROLES.CUSTOMER &&
      String(application.customerId) !== String(req.user.customerRef)
    ) {
      throw new ApiError(403, 'Access denied.');
    }

    if (!['Draft', 'Rejected'].includes(application.status) && !STAFF_ROLES.includes(req.user.role)) {
      throw new ApiError(400, 'Submitted applications cannot be edited directly by customers.');
    }

    const { applicantDetails, selection, action, remarks } = req.body;
    if (applicantDetails) {
      const { ekycPin, ...safeDetails } = applicantDetails;
      application.applicantDetails = {
        ...application.applicantDetails.toObject(),
        ...safeDetails,
        ekycPinProvided: Boolean(ekycPin) || application.applicantDetails.ekycPinProvided,
      };
    }
    if (selection) {
      application.selection = { ...application.selection.toObject(), ...selection };
    }
    if (remarks !== undefined) application.remarks = remarks;

    if (action === 'SUBMIT') {
      if (application.applicationMode === 'PAN_BASED') {
        const missing = validatePanSubmissionFields(application.applicantDetails);
        if (missing.length > 0) {
          throw new ApiError(400, `Missing/invalid fields: ${missing.join(', ')}`, missing);
        }
      }
      const prev = application.status;
      application.status = 'Submitted';
      application.submittedAt = new Date();
      await ApplicationStatusHistory.create({
        applicationId: application._id,
        previousStatus: prev,
        newStatus: 'Submitted',
        updatedBy: req.user._id,
        updatedByRole: req.user.role,
        updatedByName: req.user.name,
        remarks: remarks || 'Draft submitted for verification',
      });
    }

    application.updatedBy = req.user._id;
    await application.save();

    res.json({ success: true, message: 'Application updated.', data: { application } });
  })
);

// Assign Application to Employee (Admin / Super Admin / Manager)
router.patch(
  '/:id/assign',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER),
  asyncHandler(async (req, res) => {
    const { employeeId } = req.body;
    if (!employeeId) throw new ApiError(400, 'employeeId is required.');

    const [application, employee] = await Promise.all([
      Application.findById(req.params.id),
      Employee.findById(employeeId),
    ]);
    if (!application) throw new ApiError(404, 'Application not found.');
    if (!employee || !employee.isActive) throw new ApiError(404, 'Active employee not found.');

    application.assignedEmployeeId = employee._id;
    application.assignedBy = req.user._id;
    application.assignedAt = new Date();
    if (application.status === 'Submitted') {
      const prev = application.status;
      application.status = 'Pending Document Verification';
      await ApplicationStatusHistory.create({
        applicationId: application._id,
        previousStatus: prev,
        newStatus: 'Pending Document Verification',
        updatedBy: req.user._id,
        updatedByRole: req.user.role,
        updatedByName: req.user.name,
        remarks: `Assigned to ${employee.fullName} (${employee.employeeCode})`,
      });
    }
    await application.save();

    await createNotification({
      recipientUserId: employee.userId,
      title: 'New DSC Application Assigned',
      message: `Application ${application.applicationId} has been assigned to you.`,
      type: 'ASSIGNMENT',
      relatedEntity: 'Application',
      relatedId: application._id,
    });

    await recordAuditLog({
      user: req.user,
      action: 'APPLICATION_ASSIGNED',
      resourceType: 'Application',
      resourceId: application._id,
      details: { applicationId: application.applicationId, employeeCode: employee.employeeCode },
      req,
    });

    res.json({
      success: true,
      message: `Application assigned to ${employee.fullName}.`,
      data: { application },
    });
  })
);

// Role-based Workflow Status Update
router.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const { status: newStatus, remarks = '' } = req.body;
    if (!APPLICATION_STATUSES.includes(newStatus)) {
      throw new ApiError(400, 'Invalid application status.');
    }

    const application = await Application.findById(req.params.id).populate('customerId', 'userId customerName');
    if (!application) throw new ApiError(404, 'Application not found.');

    if (
      req.user.role === ROLES.CUSTOMER &&
      String(application.customerId?._id) !== String(req.user.customerRef)
    ) {
      throw new ApiError(403, 'Access denied.');
    }

    const permittedForRole = ROLE_STATUS_PERMISSIONS[req.user.role] || [];
    if (!permittedForRole.includes(newStatus)) {
      throw new ApiError(
        403,
        `Role '${req.user.role}' is not permitted to transition applications to '${newStatus}'.`
      );
    }

    const allowedNext = STATUS_TRANSITIONS[application.status] || [];
    if (
      application.status !== newStatus &&
      !allowedNext.includes(newStatus) &&
      ![ROLES.SUPER_ADMIN, ROLES.ADMIN].includes(req.user.role)
    ) {
      throw new ApiError(
        400,
        `Invalid workflow transition from '${application.status}' to '${newStatus}'.`
      );
    }

    const previousStatus = application.status;
    application.status = newStatus;
    if (newStatus === 'Submitted' && !application.submittedAt) application.submittedAt = new Date();
    if (newStatus === 'Completed') application.completedAt = new Date();
    if (remarks) application.remarks = remarks;
    application.updatedBy = req.user._id;
    await application.save();

    await ApplicationStatusHistory.create({
      applicationId: application._id,
      previousStatus,
      newStatus,
      updatedBy: req.user._id,
      updatedByRole: req.user.role,
      updatedByName: req.user.name,
      remarks,
    });

    if (application.customerId?.userId) {
      await createNotification({
        recipientUserId: application.customerId.userId,
        title: `Application ${application.applicationId} Update`,
        message: `Your DSC application status changed from ${previousStatus} to ${newStatus}.`,
        type: newStatus === 'Rejected' ? 'WARNING' : 'INFO',
        relatedEntity: 'Application',
        relatedId: application._id,
      });
    }

    await recordAuditLog({
      user: req.user,
      action: 'APPLICATION_STATUS_UPDATED',
      resourceType: 'Application',
      resourceId: application._id,
      details: { applicationId: application.applicationId, previousStatus, newStatus, remarks },
      req,
    });

    res.json({
      success: true,
      message: `Status updated to '${newStatus}'.`,
      data: { application },
    });
  })
);

export default router;
