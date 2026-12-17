import express from 'express';
import SystemSetting from '../models/SystemSetting.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import { getDbMode } from '../config/database.js';
import { env } from '../config/env.js';
import { ROLES } from '../utils/constants.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { recordAuditLog } from '../services/auditService.js';

const router = express.Router();

// Public configuration for branding, domain links, and support info
router.get(
  '/public-config',
  asyncHandler(async (req, res) => {
    const settings = await SystemSetting.findOne({ key: 'global' });
    res.json({
      success: true,
      data: {
        companyName: settings?.companyName || 'TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED',
        projectName: settings?.projectName || 'TRIVENI DSC Application Management System',
        supportEmail: settings?.supportEmail || 'support@trivenidsc.com',
        supportPhone: settings?.supportPhone || '+91-9876543210',
        mainWebsiteUrl: settings?.mainWebsiteUrl || env.mainWebsiteUrl,
        portalUrl: settings?.portalUrl || env.portalUrl,
        dbMode: getDbMode(),
      },
    });
  })
);

// Protected system settings
router.get(
  '/settings',
  authenticate,
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const settings = await SystemSetting.findOne({ key: 'global' });
    res.json({ success: true, data: { settings } });
  })
);

router.patch(
  '/settings',
  authenticate,
  authorize(ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const allowedFields = [
      'companyName',
      'projectName',
      'supportEmail',
      'supportPhone',
      'companyAddress',
      'companyGstin',
      'mainWebsiteUrl',
      'portalUrl',
      'duplicateChecks',
      'uploadLimits',
      'pricingDefaults',
      'integrations',
      'backupPolicy',
    ];
    const update = { updatedBy: req.user._id };
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    }

    const settings = await SystemSetting.findOneAndUpdate({ key: 'global' }, update, {
      new: true,
      upsert: true,
      runValidators: true,
    });

    await recordAuditLog({
      user: req.user,
      action: 'SYSTEM_SETTINGS_UPDATED',
      resourceType: 'SystemSetting',
      resourceId: settings._id,
      details: Object.keys(update),
      req,
    });

    res.json({ success: true, message: 'System settings saved.', data: { settings } });
  })
);

// User Notifications
router.get(
  '/notifications',
  authenticate,
  asyncHandler(async (req, res) => {
    const notifications = await Notification.find({ recipientUserId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30);
    const unreadCount = await Notification.countDocuments({
      recipientUserId: req.user._id,
      isRead: false,
    });
    res.json({ success: true, data: { notifications, unreadCount } });
  })
);

router.patch(
  '/notifications/:id/read',
  authenticate,
  asyncHandler(async (req, res) => {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientUserId: req.user._id },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    if (!notif) throw new ApiError(404, 'Notification not found.');
    res.json({ success: true, data: { notification: notif } });
  })
);

router.patch(
  '/notifications/read-all',
  authenticate,
  asyncHandler(async (req, res) => {
    await Notification.updateMany(
      { recipientUserId: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    res.json({ success: true, message: 'All notifications marked as read.' });
  })
);

// Audit Logs (Super Admin & Admin)
router.get(
  '/audit-logs',
  authenticate,
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { resourceType, action, page = 1, limit = 40 } = req.query;
    const filter = {};
    if (resourceType) filter.resourceType = resourceType;
    if (action) filter.action = { $regex: action, $options: 'i' };

    const skip = (Number(page) - 1) * Number(limit);
    const [logs, total] = await Promise.all([
      AuditLog.find(filter).sort({ timestamp: -1 }).skip(skip).limit(Number(limit)),
      AuditLog.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        logs,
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

export default router;
