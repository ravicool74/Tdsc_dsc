import express from 'express';
import { z } from 'zod';
import Customer from '../models/Customer.js';
import Application from '../models/Application.js';
import Payment from '../models/Payment.js';
import Document from '../models/Document.js';
import SystemSetting from '../models/SystemSetting.js';
import { getNextSequence } from '../models/Counter.js';
import { CUSTOMER_TYPES, ROLES, STAFF_ROLES } from '../utils/constants.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { recordAuditLog } from '../services/auditService.js';

const router = express.Router();

const customerSchema = z.object({
  customerName: z.string().trim().min(2, 'Customer name is required').max(140),
  fatherOrHusbandName: z.string().trim().max(140).optional().default(''),
  mobileNumber: z.string().trim().regex(/^[6-9]\d{9}$/, 'Valid 10-digit Indian mobile number required'),
  alternateMobileNumber: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Invalid alternate mobile number')
    .optional()
    .or(z.literal('')),
  emailId: z.string().trim().email('Valid email ID is required'),
  panNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'Invalid PAN format (e.g., ABCDE1234F)')
    .optional()
    .or(z.literal('')),
  address: z.string().trim().max(500).optional().default(''),
  city: z.string().trim().max(100).optional().default(''),
  district: z.string().trim().max(100).optional().default(''),
  state: z.string().trim().max(100).optional().default(''),
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'PIN Code must be 6 digits')
    .optional()
    .or(z.literal('')),
  customerType: z.enum(CUSTOMER_TYPES).optional().default('Individual'),
  notes: z.string().trim().max(1000).optional().default(''),
});

router.use(authenticate);

// Check configurable duplicates
const checkDuplicateCustomer = async ({ panNumber, mobileNumber, emailId }, excludeId = null) => {
  const settings = await SystemSetting.findOne({ key: 'global' });
  const rules = settings?.duplicateChecks || {
    checkPan: true,
    checkMobile: true,
    checkEmail: false,
  };

  const conditions = [];
  if (rules.checkPan && panNumber) {
    conditions.push({ panNumber: panNumber.toUpperCase() });
  }
  if (rules.checkMobile && mobileNumber) {
    conditions.push({ mobileNumber });
  }
  if (rules.checkEmail && emailId) {
    conditions.push({ emailId: emailId.toLowerCase() });
  }

  if (conditions.length === 0) return null;

  const query = { $or: conditions };
  if (excludeId) query._id = { $ne: excludeId };

  return Customer.findOne(query);
};

// List / Search Customers
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', customerType = '', page = 1, limit = 20 } = req.query;
    const filter = {};

    if (req.user.role === ROLES.CUSTOMER) {
      filter.userId = req.user._id;
    }

    if (customerType) filter.customerType = customerType;
    if (search) {
      filter.$or = [
        { customerId: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { mobileNumber: { $regex: search, $options: 'i' } },
        { panNumber: { $regex: search, $options: 'i' } },
        { emailId: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [customers, total] = await Promise.all([
      Customer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Customer.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        customers,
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

// Create Customer Master (Staff only; Customers register via /auth/register)
router.post(
  '/',
  authorize(...STAFF_ROLES),
  validateBody(customerSchema),
  asyncHandler(async (req, res) => {
    const duplicate = await checkDuplicateCustomer(req.body);
    if (duplicate) {
      throw new ApiError(
        409,
        `Duplicate customer record found (${duplicate.customerId} - ${duplicate.customerName}). Configurable duplicate check prevented creation.`
      );
    }

    const customerId = await getNextSequence('TRV-CUST', 5);
    const customer = await Customer.create({
      ...req.body,
      customerId,
      emailId: req.body.emailId.toLowerCase(),
      panNumber: req.body.panNumber ? req.body.panNumber.toUpperCase() : undefined,
      createdBy: req.user._id,
    });

    await recordAuditLog({
      user: req.user,
      action: 'CUSTOMER_CREATED',
      resourceType: 'Customer',
      resourceId: customer._id,
      details: { customerId: customer.customerId, customerName: customer.customerName },
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Customer created successfully.',
      data: { customer },
    });
  })
);

// View Customer Profile + Application History + Payment History + Documents
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      throw new ApiError(404, 'Customer not found.');
    }

    if (
      req.user.role === ROLES.CUSTOMER &&
      String(customer.userId) !== String(req.user._id) &&
      String(req.user.customerRef) !== String(customer._id)
    ) {
      throw new ApiError(403, 'Access denied to this customer profile.');
    }

    const [applications, payments, documents] = await Promise.all([
      Application.find({ customerId: customer._id })
        .populate('assignedEmployeeId', 'employeeCode fullName')
        .sort({ createdAt: -1 }),
      Payment.find({ customerId: customer._id }).sort({ paymentDate: -1 }),
      Document.find({ customerId: customer._id, isReplaced: false }).sort({ createdAt: -1 }),
    ]);

    res.json({
      success: true,
      data: { customer, applications, payments, documents },
    });
  })
);

// Update Customer
router.patch(
  '/:id',
  validateBody(customerSchema.partial()),
  asyncHandler(async (req, res) => {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      throw new ApiError(404, 'Customer not found.');
    }

    if (
      req.user.role === ROLES.CUSTOMER &&
      String(customer.userId) !== String(req.user._id) &&
      String(req.user.customerRef) !== String(customer._id)
    ) {
      throw new ApiError(403, 'Access denied to update this customer profile.');
    }

    const mergedCheck = {
      panNumber: req.body.panNumber ?? customer.panNumber,
      mobileNumber: req.body.mobileNumber ?? customer.mobileNumber,
      emailId: req.body.emailId ?? customer.emailId,
    };
    const duplicate = await checkDuplicateCustomer(mergedCheck, customer._id);
    if (duplicate) {
      throw new ApiError(
        409,
        `Update conflicts with existing customer (${duplicate.customerId} - ${duplicate.customerName}).`
      );
    }

    Object.assign(customer, req.body);
    if (req.body.emailId) customer.emailId = req.body.emailId.toLowerCase();
    if (req.body.panNumber === '') customer.panNumber = undefined;
    await customer.save();

    await recordAuditLog({
      user: req.user,
      action: 'CUSTOMER_UPDATED',
      resourceType: 'Customer',
      resourceId: customer._id,
      details: { customerId: customer.customerId },
      req,
    });

    res.json({
      success: true,
      message: 'Customer updated successfully.',
      data: { customer },
    });
  })
);

export default router;
