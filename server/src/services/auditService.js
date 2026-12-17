import AuditLog from '../models/AuditLog.js';

export const recordAuditLog = async ({
  user = null,
  action,
  resourceType,
  resourceId = '',
  details = {},
  req = null,
}) => {
  try {
    await AuditLog.create({
      actorUserId: user?._id || null,
      actorName: user?.name || 'System',
      actorRole: user?.role || 'system',
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : '',
      details,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      userAgent: req?.headers?.['user-agent'] || '',
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit log:', err.message);
  }
};
