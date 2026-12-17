import express from 'express';
import multer from 'multer';
import path from 'path';
import Document from '../models/Document.js';
import Customer from '../models/Customer.js';
import Application from '../models/Application.js';
import SystemSetting from '../models/SystemSetting.js';
import { DOCUMENT_CATEGORIES, ROLES, STAFF_ROLES } from '../utils/constants.js';
import { env } from '../config/env.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { saveFileToStorage, readFileFromStorage } from '../services/storageService.js';
import { recordAuditLog } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';

const router = express.Router();

const STANDARD_MIMES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const STANDARD_EXTS = ['.pdf', '.jpg', '.jpeg', '.png'];
const XML_MIMES = ['application/zip', 'application/x-zip-compressed', 'text/xml', 'application/xml'];
const XML_EXTS = ['.zip', '.xml'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // Hard ceiling; per-setting limit enforced in handler
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const isStandard = STANDARD_MIMES.includes(file.mimetype) && STANDARD_EXTS.includes(ext);
    const isXmlZip = XML_MIMES.includes(file.mimetype) && XML_EXTS.includes(ext);
    if (isStandard || isXmlZip) {
      return cb(null, true);
    }
    return cb(new ApiError(400, 'Only PDF, JPG, JPEG, PNG (or XML/ZIP for Aadhaar Offline) files are allowed.'));
  },
});

router.use(authenticate);

// List Documents
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { applicationId, customerId, category, verificationStatus, page = 1, limit = 30 } = req.query;
    const filter = { isReplaced: false };

    if (req.user.role === ROLES.CUSTOMER) {
      filter.customerId = req.user.customerRef;
    } else if (customerId) {
      filter.customerId = customerId;
    }

    if (applicationId) filter.applicationId = applicationId;
    if (category) filter.category = category;
    if (verificationStatus) filter.verificationStatus = verificationStatus;

    const skip = (Number(page) - 1) * Number(limit);
    const [documents, total] = await Promise.all([
      Document.find(filter)
        .populate('customerId', 'customerId customerName')
        .populate('applicationId', 'applicationId status')
        .populate('verifiedBy', 'name role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Document.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        documents,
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

// Upload Document
router.post(
  '/upload',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new ApiError(400, 'Document file is required.');
    }

    const { customerId, applicationId = null, category } = req.body;
    if (!DOCUMENT_CATEGORIES.includes(category)) {
      throw new ApiError(400, 'Invalid document category.');
    }

    // Enforce dynamic file size limit from system_settings
    const settings = await SystemSetting.findOne({ key: 'global' });
    const maxMb = settings?.uploadLimits?.maxFileSizeMb || env.maxFileSizeMb || 5;
    if (req.file.size > maxMb * 1024 * 1024) {
      throw new ApiError(413, `File size exceeds the configured ${maxMb} MB limit.`);
    }

    // Standard docs must be PDF/JPG/JPEG/PNG unless Aadhaar Offline XML
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (category !== 'Aadhaar Offline XML' && !STANDARD_EXTS.includes(ext)) {
      throw new ApiError(400, 'Allowed document formats for this category: PDF, JPG, JPEG, PNG.');
    }

    const resolvedCustomerId =
      req.user.role === ROLES.CUSTOMER ? req.user.customerRef : customerId;
    const customer = await Customer.findById(resolvedCustomerId);
    if (!customer) throw new ApiError(404, 'Customer not found.');

    if (applicationId) {
      const app = await Application.findById(applicationId);
      if (!app) throw new ApiError(404, 'Application not found.');
      if (
        req.user.role === ROLES.CUSTOMER &&
        String(app.customerId) !== String(customer._id)
      ) {
        throw new ApiError(403, 'Access denied to upload to this application.');
      }
    }

    const stored = await saveFileToStorage({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      customerId: customer._id,
    });

    const doc = await Document.create({
      applicationId: applicationId || null,
      customerId: customer._id,
      category,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storageProvider: stored.storageProvider,
      storageKey: stored.storageKey,
      fileUrl: stored.fileUrl,
      checksumSha256: stored.checksumSha256,
      uploadedBy: req.user._id,
    });

    await recordAuditLog({
      user: req.user,
      action: 'DOCUMENT_UPLOADED',
      resourceType: 'Document',
      resourceId: doc._id,
      details: { category, originalName: doc.originalName, fileSize: doc.fileSize },
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully.',
      data: { document: doc },
    });
  })
);

// Replace Document (versioning)
router.post(
  '/:id/replace',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(400, 'Replacement file is required.');
    const oldDoc = await Document.findById(req.params.id);
    if (!oldDoc) throw new ApiError(404, 'Document not found.');

    if (
      req.user.role === ROLES.CUSTOMER &&
      String(oldDoc.customerId) !== String(req.user.customerRef)
    ) {
      throw new ApiError(403, 'Access denied.');
    }

    const stored = await saveFileToStorage({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      customerId: oldDoc.customerId,
    });

    const newDoc = await Document.create({
      applicationId: oldDoc.applicationId,
      customerId: oldDoc.customerId,
      category: oldDoc.category,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storageProvider: stored.storageProvider,
      storageKey: stored.storageKey,
      fileUrl: stored.fileUrl,
      checksumSha256: stored.checksumSha256,
      uploadedBy: req.user._id,
      version: oldDoc.version + 1,
    });

    oldDoc.isReplaced = true;
    oldDoc.replacedByDocumentId = newDoc._id;
    await oldDoc.save();

    await recordAuditLog({
      user: req.user,
      action: 'DOCUMENT_REPLACED',
      resourceType: 'Document',
      resourceId: newDoc._id,
      details: { oldDocumentId: oldDoc._id, version: newDoc.version },
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Document replaced successfully.',
      data: { document: newDoc },
    });
  })
);

// Verify / Reject Document
router.patch(
  '/:id/verify',
  authorize(...STAFF_ROLES),
  asyncHandler(async (req, res) => {
    const { verificationStatus, verificationRemarks = '' } = req.body;
    if (!['Verified', 'Rejected', 'Pending'].includes(verificationStatus)) {
      throw new ApiError(400, 'Invalid verificationStatus.');
    }

    const doc = await Document.findById(req.params.id).populate('customerId', 'userId');
    if (!doc) throw new ApiError(404, 'Document not found.');

    doc.verificationStatus = verificationStatus;
    doc.verificationRemarks = verificationRemarks;
    doc.verifiedBy = req.user._id;
    doc.verifiedAt = new Date();
    await doc.save();

    if (doc.customerId?.userId) {
      await createNotification({
        recipientUserId: doc.customerId.userId,
        title: `Document ${verificationStatus}: ${doc.category}`,
        message: verificationRemarks || `Your ${doc.category} status is now ${verificationStatus}.`,
        type: verificationStatus === 'Rejected' ? 'WARNING' : 'VERIFICATION',
        relatedEntity: 'Document',
        relatedId: doc._id,
      });
    }

    await recordAuditLog({
      user: req.user,
      action: 'DOCUMENT_VERIFIED',
      resourceType: 'Document',
      resourceId: doc._id,
      details: { verificationStatus, verificationRemarks },
      req,
    });

    res.json({
      success: true,
      message: `Document marked as ${verificationStatus}.`,
      data: { document: doc },
    });
  })
);

// Authenticated Download / Preview
router.get(
  '/:id/download',
  asyncHandler(async (req, res) => {
    const doc = await Document.findById(req.params.id);
    if (!doc) throw new ApiError(404, 'Document not found.');

    if (
      req.user.role === ROLES.CUSTOMER &&
      String(doc.customerId) !== String(req.user.customerRef)
    ) {
      throw new ApiError(403, 'Access denied to download this document.');
    }

    const buffer = await readFileFromStorage(doc);
    await recordAuditLog({
      user: req.user,
      action: req.query.inline === 'true' ? 'DOCUMENT_PREVIEWED' : 'DOCUMENT_DOWNLOADED',
      resourceType: 'Document',
      resourceId: doc._id,
      details: { originalName: doc.originalName },
      req,
    });

    res.setHeader('Content-Type', doc.mimeType);
    const disposition = req.query.inline === 'true' ? 'inline' : 'attachment';
    res.setHeader('Content-Disposition', `${disposition}; filename="${doc.originalName}"`);
    res.send(buffer);
  })
);

export default router;
