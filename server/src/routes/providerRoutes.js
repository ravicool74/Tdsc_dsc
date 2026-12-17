import express from 'express';
import { z } from 'zod';
import Application from '../models/Application.js';
import ProviderIntegration from '../models/ProviderIntegration.js';
import ProviderSyncLog from '../models/ProviderSyncLog.js';
import ApplicationStatusHistory from '../models/ApplicationStatusHistory.js';
import { ROLES, STAFF_ROLES } from '../utils/constants.js';
import { encryptText } from '../utils/crypto.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { recordAuditLog } from '../services/auditService.js';
import { getProDigiSignStatus, submitToProDigiSign } from '../services/prodigiSignService.js';

const router = express.Router();
router.use(authenticate, authorize(...STAFF_ROLES));

const manualRefSchema = z.object({
  providerReferenceId: z.string().trim().min(2, 'Provider reference number is required').max(120),
  providerStatus: z.string().trim().max(120).optional().default('Submitted via Approved Manual Portal'),
  newApplicationStatus: z
    .enum(['Submitted to Provider', 'Provider Processing', 'Approved', 'Completed'])
    .default('Submitted to Provider'),
  remarks: z.string().trim().max(500).optional().default(''),
});

// Get ProDigiSign integration state + Ready for Submission queue + recent logs
router.get(
  '/prodigisign/overview',
  asyncHandler(async (req, res) => {
    const [statusInfo, readyQueue, submittedList, syncLogs] = await Promise.all([
      getProDigiSignStatus(),
      Application.find({ status: 'Ready for Submission' })
        .populate('customerId', 'customerId customerName mobileNumber')
        .populate('assignedEmployeeId', 'fullName employeeCode')
        .sort({ updatedAt: -1 })
        .limit(50),
      Application.find({
        status: { $in: ['Submitted to Provider', 'Provider Processing', 'Approved'] },
      })
        .populate('customerId', 'customerId customerName')
        .sort({ updatedAt: -1 })
        .limit(50),
      ProviderSyncLog.find({ providerCode: 'PRODIGISIGN' })
        .populate('applicationId', 'applicationId status')
        .populate('triggeredBy', 'name role')
        .sort({ createdAt: -1 })
        .limit(50),
    ]);

    res.json({
      success: true,
      data: {
        statusInfo,
        readyQueue,
        submittedList,
        syncLogs,
      },
    });
  })
);

// Manual reference entry (for approved manual provider workflow when API is unavailable)
router.post(
  '/prodigisign/manual-reference/:applicationId',
  validateBody(manualRefSchema),
  asyncHandler(async (req, res) => {
    const application = await Application.findById(req.params.applicationId);
    if (!application) throw new ApiError(404, 'Application not found.');

    const { providerReferenceId, providerStatus, newApplicationStatus, remarks } = req.body;
    const prevStatus = application.status;

    application.status = newApplicationStatus;
    application.providerWorkflow.submissionMode = 'MANUAL_WORKFLOW';
    application.providerWorkflow.providerReferenceId = providerReferenceId;
    application.providerWorkflow.providerStatus = providerStatus;
    application.providerWorkflow.submittedToProviderAt =
      application.providerWorkflow.submittedToProviderAt || new Date();
    application.providerWorkflow.lastSyncedAt = new Date();
    if (newApplicationStatus === 'Completed') application.completedAt = new Date();
    application.updatedBy = req.user._id;
    await application.save();

    await ApplicationStatusHistory.create({
      applicationId: application._id,
      previousStatus: prevStatus,
      newStatus: newApplicationStatus,
      updatedBy: req.user._id,
      updatedByRole: req.user.role,
      updatedByName: req.user.name,
      remarks:
        remarks ||
        `Manual provider reference recorded: ${providerReferenceId} (${providerStatus})`,
    });

    const syncLog = await ProviderSyncLog.create({
      providerCode: 'PRODIGISIGN',
      applicationId: application._id,
      action: 'MANUAL_REFERENCE_ENTRY',
      status: 'MANUAL_RECORDED',
      providerReferenceId,
      requestSummary: { newApplicationStatus, providerStatus },
      responseSummary: { recordedBy: req.user.name },
      triggeredBy: req.user._id,
    });

    await recordAuditLog({
      user: req.user,
      action: 'PRODIGISIGN_MANUAL_REF_RECORDED',
      resourceType: 'Application',
      resourceId: application._id,
      details: { applicationId: application.applicationId, providerReferenceId, newApplicationStatus },
      req,
    });

    res.json({
      success: true,
      message: `Manual provider reference ${providerReferenceId} saved.`,
      data: { application, syncLog },
    });
  })
);

// Attempt API submission (safe: keeps in Ready for Submission if API is unconfigured)
router.post(
  '/prodigisign/submit/:applicationId',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE),
  asyncHandler(async (req, res) => {
    const application = await Application.findById(req.params.applicationId);
    if (!application) throw new ApiError(404, 'Application not found.');
    if (application.status !== 'Ready for Submission') {
      throw new ApiError(400, 'Application must be in "Ready for Submission" status first.');
    }

    const result = await submitToProDigiSign({ application, user: req.user });
    res.json({
      success: true,
      message: result.message,
      data: result,
    });
  })
);

// Retry failed / scheduled sync log
router.post(
  '/prodigisign/retry/:logId',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const log = await ProviderSyncLog.findById(req.params.logId);
    if (!log) throw new ApiError(404, 'Sync log not found.');
    const application = await Application.findById(log.applicationId);
    if (!application) throw new ApiError(404, 'Application not found.');

    const result = await submitToProDigiSign({ application, user: req.user });
    res.json({
      success: true,
      message: result.message,
      data: result,
    });
  })
);

// Super Admin: Update provider integration configuration metadata
router.patch(
  '/prodigisign/config',
  authorize(ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const { mode, apiBaseUrl, documentationStatus, configNotes, retryMaxAttempts } = req.body;
    const update = {
      ...(mode ? { mode } : {}),
      ...(apiBaseUrl !== undefined ? { apiBaseUrl } : {}),
      ...(documentationStatus !== undefined ? { documentationStatus } : {}),
      ...(retryMaxAttempts !== undefined ? { retryMaxAttempts } : {}),
      ...(configNotes ? { encryptedConfigNote: encryptText(configNotes) } : {}),
      updatedBy: req.user._id,
    };

    const config = await ProviderIntegration.findOneAndUpdate(
      { providerCode: 'PRODIGISIGN' },
      update,
      { new: true, upsert: true }
    );

    await recordAuditLog({
      user: req.user,
      action: 'PROVIDER_CONFIG_UPDATED',
      resourceType: 'ProviderIntegration',
      resourceId: config._id,
      details: { mode: config.mode },
      req,
    });

    res.json({ success: true, message: 'Provider configuration updated.', data: { config } });
  })
);

export default router;
