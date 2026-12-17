import ProviderIntegration from '../models/ProviderIntegration.js';
import ProviderSyncLog from '../models/ProviderSyncLog.js';
import Application from '../models/Application.js';
import ApplicationStatusHistory from '../models/ApplicationStatusHistory.js';
import { env } from '../config/env.js';

export const getProDigiSignStatus = async () => {
  const config = await ProviderIntegration.findOne({ providerCode: 'PRODIGISIGN' });
  const envConfigured = Boolean(
    env.prodigiSignApiEnabled &&
      env.prodigiSignApiBaseUrl &&
      env.prodigiSignPartnerId &&
      env.prodigiSignApiKey &&
      env.prodigiSignApiSecret
  );

  return {
    providerCode: 'PRODIGISIGN',
    providerName: config?.providerName || 'ProDigiSign (Professional DigiSign Pvt. Ltd.)',
    apiConfigured: envConfigured,
    mode: envConfigured ? config?.mode || 'API_SANDBOX' : 'MANUAL_WORKFLOW',
    apiBaseUrl: envConfigured ? env.prodigiSignApiBaseUrl : '',
    documentationNote:
      'ProDigiSign partner API documentation and credentials are restricted behind authorized Partner Portal onboarding. When API credentials are not configured, eligible applications remain in "Ready for Submission" for authorized manual provider processing.',
    config,
  };
};

export const submitToProDigiSign = async ({ application, user }) => {
  const statusInfo = await getProDigiSignStatus();

  if (!statusInfo.apiConfigured) {
    const log = await ProviderSyncLog.create({
      providerCode: 'PRODIGISIGN',
      applicationId: application._id,
      action: 'SUBMIT',
      status: 'SKIPPED_NO_API',
      requestSummary: { applicationId: application.applicationId, mode: 'MANUAL_WORKFLOW' },
      responseSummary: {
        note: 'ProDigiSign API credentials not configured. Application kept in Ready for Submission for manual workflow.',
      },
      errorMessage: 'Provider API access unavailable; manual submission workflow required.',
      triggeredBy: user._id,
    });

    return {
      submittedViaApi: false,
      mode: 'MANUAL_WORKFLOW',
      message:
        'ProDigiSign API credentials are not configured. Application remains in "Ready for Submission" for manual provider processing and reference entry.',
      log,
    };
  }

  // Authorized API transmission path (only executes when real credentials & base URL are provided via env)
  try {
    const response = await fetch(`${env.prodigiSignApiBaseUrl.replace(/\/$/, '')}/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Partner-Id': env.prodigiSignPartnerId,
        'X-Api-Key': env.prodigiSignApiKey,
      },
      body: JSON.stringify({
        externalApplicationId: application.applicationId,
        selection: application.selection,
        applicantDetails: {
          nameAsPerPan: application.applicantDetails.nameAsPerPan,
          panNumber: application.applicantDetails.panNumber,
          emailId: application.applicantDetails.emailId,
          mobileNumber: application.applicantDetails.mobileNumber,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Provider API responded with HTTP ${response.status}`);
    }

    const body = await response.json();
    const providerReferenceId = body.referenceId || body.pid || '';

    const prev = application.status;
    application.status = 'Submitted to Provider';
    application.providerWorkflow.submissionMode = 'API_INTEGRATED';
    application.providerWorkflow.providerReferenceId = providerReferenceId;
    application.providerWorkflow.providerStatus = body.status || 'Submitted';
    application.providerWorkflow.submittedToProviderAt = new Date();
    application.providerWorkflow.lastSyncedAt = new Date();
    application.providerWorkflow.syncError = '';
    await application.save();

    await ApplicationStatusHistory.create({
      applicationId: application._id,
      previousStatus: prev,
      newStatus: 'Submitted to Provider',
      updatedBy: user._id,
      updatedByRole: user.role,
      updatedByName: user.name,
      remarks: `Submitted via ProDigiSign API (Ref: ${providerReferenceId})`,
    });

    const log = await ProviderSyncLog.create({
      providerCode: 'PRODIGISIGN',
      applicationId: application._id,
      action: 'SUBMIT',
      status: 'SUCCESS',
      providerReferenceId,
      requestSummary: { applicationId: application.applicationId },
      responseSummary: body,
      triggeredBy: user._id,
    });

    return {
      submittedViaApi: true,
      mode: 'API_INTEGRATED',
      message: 'Application submitted to ProDigiSign API.',
      log,
    };
  } catch (err) {
    const retryAt = new Date(Date.now() + 60 * 1000);
    application.providerWorkflow.syncError = err.message;
    await application.save();

    const log = await ProviderSyncLog.create({
      providerCode: 'PRODIGISIGN',
      applicationId: application._id,
      action: 'SUBMIT',
      status: 'RETRY_SCHEDULED',
      errorMessage: err.message,
      retryCount: 1,
      nextRetryAt: retryAt,
      triggeredBy: user._id,
    });

    return {
      submittedViaApi: false,
      mode: 'API_INTEGRATED',
      message: `API submission failed (${err.message}). Scheduled for retry.`,
      log,
    };
  }
};
