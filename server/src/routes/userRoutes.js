import express from 'express';
import { z } from 'zod';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import { getNextSequence } from '../models/Counter.js';
import { ALL_ROLES, ROLES } from '../utils/constants.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { recordAuditLog } from '../services/auditService.js';

const router = express.Router();

const createStaffSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Valid 10-digit Indian mobile number required'),
  password: z.string().min(8).max(100),
  role: z.enum([ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE]),
  designation: z.string().trim().optional(),
  department: z.string().trim().optional(),
});

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/).optional(),
  role: z.enum(ALL_ROLES).optional(),
  isActive: z.boolean().optional(),
  designation: z.string().trim().optional(),
  department: z.string().trim().optional(),
});

router.use(authenticate);

// List employees for assignment dropdowns (Admin, Super Admin, Manager)
router.get(
  '/employees',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER),
  asyncHandler(async (req, res) => {
    const employees = await Employee.find({ isActive: true })
      .populate('userId', 'name email role isActive lastLoginAt')
      .sort({ fullName: 1 });
    res.json({ success: true, data: { employees } });
  })
);

// List all users (Super Admin & Admin)
router.get(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER),
  asyncHandler(async (req, res) => {
    const { role, search = '', page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { mobile: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash -refreshTokenHash')
        .populate('employeeRef', 'employeeCode designation department isActive')
        .populate('customerRef', 'customerId customerType')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        users,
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

// Create Admin, Manager, or Employee (Super Admin can create all; Admin can create Manager/Employee)
router.post(
  '/',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  validateBody(createStaffSchema),
  asyncHandler(async (req, res) => {
    const { name, email, mobile, password, role, designation, department } = req.body;

    if (
      req.user.role === ROLES.ADMIN &&
      (role === ROLES.SUPER_ADMIN || role === ROLES.ADMIN)
    ) {
      throw new ApiError(403, 'Only Super Admin can create Admin or Super Admin accounts.');
    }

    const normalizedEmail = email.toLowerCase();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      throw new ApiError(409, 'User with this email already exists.');
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      name,
      email: normalizedEmail,
      mobile,
      passwordHash,
      role,
    });

    const employeeCode = await getNextSequence('TRV-EMP', 4);
    const employee = await Employee.create({
      employeeCode,
      userId: user._id,
      fullName: name,
      email: normalizedEmail,
      mobileNumber: mobile,
      designation:
        designation ||
        (role === ROLES.ADMIN
          ? 'System Administrator'
          : role === ROLES.MANAGER
            ? 'Operations Manager'
            : 'DSC Executive'),
      department: department || 'DSC Operations',
    });

    user.employeeRef = employee._id;
    await user.save();

    await recordAuditLog({
      user: req.user,
      action: 'STAFF_USER_CREATED',
      resourceType: 'User',
      resourceId: user._id,
      details: { role, employeeCode, email: normalizedEmail },
      req,
    });

    res.status(201).json({
      success: true,
      message: `${role} account created successfully.`,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
          isActive: user.isActive,
          employeeRef: employee,
        },
      },
    });
  })
);

// Update user / toggle active / change role
router.patch(
  '/:id',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  validateBody(updateUserSchema),
  asyncHandler(async (req, res) => {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      throw new ApiError(404, 'User not found.');
    }

    if (
      req.user.role === ROLES.ADMIN &&
      (targetUser.role === ROLES.SUPER_ADMIN ||
        req.body.role === ROLES.SUPER_ADMIN ||
        req.body.role === ROLES.ADMIN)
    ) {
      throw new ApiError(403, 'Only Super Admin can modify Admin or Super Admin roles.');
    }

    const { name, mobile, role, isActive, designation, department } = req.body;
    if (name !== undefined) targetUser.name = name;
    if (mobile !== undefined) targetUser.mobile = mobile;
    if (role !== undefined) targetUser.role = role;
    if (isActive !== undefined) targetUser.isActive = isActive;
    await targetUser.save();

    if (targetUser.employeeRef) {
      const empUpdate = {};
      if (name !== undefined) empUpdate.fullName = name;
      if (mobile !== undefined) empUpdate.mobileNumber = mobile;
      if (isActive !== undefined) empUpdate.isActive = isActive;
      if (designation !== undefined) empUpdate.designation = designation;
      if (department !== undefined) empUpdate.department = department;
      if (Object.keys(empUpdate).length > 0) {
        await Employee.findByIdAndUpdate(targetUser.employeeRef, empUpdate);
      }
    }

    await recordAuditLog({
      user: req.user,
      action: 'USER_UPDATED',
      resourceType: 'User',
      resourceId: targetUser._id,
      details: req.body,
      req,
    });

    res.json({ success: true, message: 'User updated successfully.', data: { user: targetUser } });
  })
);

export default router;
