import express from 'express';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import Payment from '../models/Payment.js';
import Application from '../models/Application.js';
import SystemSetting from '../models/SystemSetting.js';
import { getNextSequence } from '../models/Counter.js';
import { PAYMENT_MODES, PAYMENT_STATUSES, ROLES, STAFF_ROLES } from '../utils/constants.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { recordAuditLog } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';

const router = express.Router();

const createPaymentSchema = z.object({
  applicationId: z.string().min(1, 'Application ID is required'),
  applicationFee: z.number().min(0),
  tokenFee: z.number().min(0).default(0),
  assistedServiceFee: z.number().min(0).default(0),
  gstRate: z.number().min(0).max(100).optional(),
  discount: z.number().min(0).default(0),
  amountPaid: z.number().min(0),
  paymentMode: z.enum(PAYMENT_MODES),
  paymentDate: z.string().optional(),
  transactionReference: z.string().trim().max(120).optional().default(''),
  remarks: z.string().trim().max(500).optional().default(''),
});

router.use(authenticate);

// List Payments
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { paymentStatus, paymentMode, applicationId, customerId, search = '', page = 1, limit = 20 } =
      req.query;
    const filter = {};

    if (req.user.role === ROLES.CUSTOMER) {
      filter.customerId = req.user.customerRef;
    } else if (customerId) {
      filter.customerId = customerId;
    }

    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (paymentMode) filter.paymentMode = paymentMode;
    if (applicationId) filter.applicationId = applicationId;
    if (search) {
      filter.$or = [
        { receiptNumber: { $regex: search, $options: 'i' } },
        { transactionReference: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate('customerId', 'customerId customerName mobileNumber emailId')
        .populate('applicationId', 'applicationId status selection')
        .populate('recordedBy', 'name role')
        .sort({ paymentDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Payment.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        payments,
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

// Record Payment (Admin, Super Admin, Manager, Employee)
router.post(
  '/',
  authorize(...STAFF_ROLES),
  validateBody(createPaymentSchema),
  asyncHandler(async (req, res) => {
    const payload = req.body;
    const application = await Application.findById(payload.applicationId).populate(
      'customerId',
      'userId customerName'
    );
    if (!application) throw new ApiError(404, 'Application not found.');

    const settings = await SystemSetting.findOne({ key: 'global' });
    const gstRate = payload.gstRate ?? application.pricing?.gstRate ?? settings?.pricingDefaults?.defaultGstRate ?? 18;
    const taxableBase = Math.max(
      0,
      payload.applicationFee + payload.tokenFee + payload.assistedServiceFee - payload.discount
    );
    const gstAmount = Math.round((taxableBase * gstRate) / 100);
    const totalAmount = taxableBase + gstAmount;
    const balanceAmount = Math.max(0, totalAmount - payload.amountPaid);

    let paymentStatus = 'Pending';
    if (payload.amountPaid >= totalAmount && totalAmount > 0) {
      paymentStatus = 'Paid';
    } else if (payload.amountPaid > 0) {
      paymentStatus = 'Partial';
    }

    const receiptNumber = await getNextSequence('TRV-RCPT', 5);
    const payment = await Payment.create({
      receiptNumber,
      applicationId: application._id,
      customerId: application.customerId._id,
      applicationFee: payload.applicationFee,
      tokenFee: payload.tokenFee,
      assistedServiceFee: payload.assistedServiceFee,
      gstRate,
      gstAmount,
      discount: payload.discount,
      totalAmount,
      amountPaid: payload.amountPaid,
      balanceAmount,
      paymentMode: payload.paymentMode,
      paymentDate: payload.paymentDate ? new Date(payload.paymentDate) : new Date(),
      transactionReference: payload.transactionReference,
      paymentStatus,
      remarks: payload.remarks,
      recordedBy: req.user._id,
    });

    if (application.customerId?.userId) {
      await createNotification({
        recipientUserId: application.customerId.userId,
        title: `Payment Receipt ${receiptNumber}`,
        message: `Payment of INR ${payload.amountPaid} recorded (${paymentStatus}) for ${application.applicationId}.`,
        type: 'PAYMENT',
        relatedEntity: 'Payment',
        relatedId: payment._id,
      });
    }

    await recordAuditLog({
      user: req.user,
      action: 'PAYMENT_RECORDED',
      resourceType: 'Payment',
      resourceId: payment._id,
      details: { receiptNumber, amountPaid: payload.amountPaid, paymentStatus },
      req,
    });

    res.status(201).json({
      success: true,
      message: `Payment receipt ${receiptNumber} recorded successfully.`,
      data: { payment },
    });
  })
);

// Update Payment (Admin / Super Admin)
router.patch(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER),
  asyncHandler(async (req, res) => {
    const payment = await Payment.findById(req.params.id);
    if (!payment) throw new ApiError(404, 'Payment record not found.');

    const { amountPaid, paymentMode, transactionReference, paymentStatus, remarks } = req.body;
    if (amountPaid !== undefined) {
      payment.amountPaid = Number(amountPaid);
      payment.balanceAmount = Math.max(0, payment.totalAmount - payment.amountPaid);
      if (!paymentStatus) {
        payment.paymentStatus =
          payment.balanceAmount === 0 ? 'Paid' : payment.amountPaid > 0 ? 'Partial' : 'Pending';
      }
    }
    if (paymentMode && PAYMENT_MODES.includes(paymentMode)) payment.paymentMode = paymentMode;
    if (transactionReference !== undefined) payment.transactionReference = transactionReference;
    if (paymentStatus && PAYMENT_STATUSES.includes(paymentStatus)) payment.paymentStatus = paymentStatus;
    if (remarks !== undefined) payment.remarks = remarks;

    await payment.save();
    await recordAuditLog({
      user: req.user,
      action: 'PAYMENT_UPDATED',
      resourceType: 'Payment',
      resourceId: payment._id,
      details: req.body,
      req,
    });

    res.json({ success: true, message: 'Payment updated.', data: { payment } });
  })
);

// Printable JSON Receipt Data
router.get(
  '/:id/receipt',
  asyncHandler(async (req, res) => {
    const payment = await Payment.findById(req.params.id)
      .populate('customerId')
      .populate('applicationId', 'applicationId selection applicantDetails')
      .populate('recordedBy', 'name');
    if (!payment) throw new ApiError(404, 'Payment not found.');

    if (
      req.user.role === ROLES.CUSTOMER &&
      String(payment.customerId?._id) !== String(req.user.customerRef)
    ) {
      throw new ApiError(403, 'Access denied to this receipt.');
    }

    const settings = await SystemSetting.findOne({ key: 'global' });
    res.json({
      success: true,
      data: {
        payment,
        company: {
          name: settings?.companyName || 'TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED',
          address: settings?.companyAddress || 'India',
          email: settings?.supportEmail || 'support@trivenidsc.com',
          phone: settings?.supportPhone || '+91-9876543210',
          gstin: settings?.companyGstin || '',
        },
      },
    });
  })
);

// Downloadable PDF Receipt
router.get(
  '/:id/receipt/pdf',
  asyncHandler(async (req, res) => {
    const payment = await Payment.findById(req.params.id)
      .populate('customerId')
      .populate('applicationId', 'applicationId selection')
      .populate('recordedBy', 'name');
    if (!payment) throw new ApiError(404, 'Payment not found.');

    if (
      req.user.role === ROLES.CUSTOMER &&
      String(payment.customerId?._id) !== String(req.user.customerRef)
    ) {
      throw new ApiError(403, 'Access denied to this receipt.');
    }

    const settings = await SystemSetting.findOne({ key: 'global' });
    const doc = new PDFDocument({ margin: 45, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${payment.receiptNumber}.pdf"`);
    doc.pipe(res);

    doc.fillColor('#0f3d7a').fontSize(16).text(settings?.companyName || 'TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED');
    doc.fillColor('#475569').fontSize(9).text(`Support: ${settings?.supportEmail || 'support@trivenidsc.com'} | Phone: ${settings?.supportPhone || ''}`);
    if (settings?.companyGstin) doc.text(`GSTIN: ${settings.companyGstin}`);
    doc.moveDown(0.5);
    doc.moveTo(45, doc.y).lineTo(550, doc.y).strokeColor('#cbd5e1').stroke();
    doc.moveDown(0.8);

    doc.fillColor('#0f172a').fontSize(14).text('PAYMENT RECEIPT', { align: 'center' });
    doc.moveDown(0.8);

    doc.fontSize(10);
    doc.text(`Receipt Number: ${payment.receiptNumber}`);
    doc.text(`Payment Date: ${new Date(payment.paymentDate).toLocaleDateString('en-IN')}`);
    doc.text(`Application ID: ${payment.applicationId?.applicationId || '-'}`);
    doc.text(`Customer: ${payment.customerId?.customerName || '-'} (${payment.customerId?.customerId || '-'})`);
    doc.text(`Mobile: ${payment.customerId?.mobileNumber || '-'}`);
    doc.text(`Payment Mode: ${payment.paymentMode} | Ref: ${payment.transactionReference || 'N/A'}`);
    doc.text(`Status: ${payment.paymentStatus}`);
    doc.moveDown(1);

    const rows = [
      ['Application / DSC Fee', `INR ${payment.applicationFee.toFixed(2)}`],
      ['Crypto Token Fee', `INR ${payment.tokenFee.toFixed(2)}`],
      ['Assisted Service Fee', `INR ${payment.assistedServiceFee.toFixed(2)}`],
      ['Discount', `- INR ${payment.discount.toFixed(2)}`],
      [`GST (${payment.gstRate}%)`, `INR ${payment.gstAmount.toFixed(2)}`],
      ['Total Amount', `INR ${payment.totalAmount.toFixed(2)}`],
      ['Amount Paid', `INR ${payment.amountPaid.toFixed(2)}`],
      ['Balance Due', `INR ${payment.balanceAmount.toFixed(2)}`],
    ];

    rows.forEach(([label, val]) => {
      doc.text(`${label}: ${val}`);
    });

    doc.moveDown(1.5);
    doc.fontSize(8).fillColor('#64748b').text('This is a computer-generated receipt from TRIVENI DSC Application Management System.');
    doc.end();
  })
);

export default router;
