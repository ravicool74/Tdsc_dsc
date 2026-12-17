import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import Customer from '../models/Customer.js';
import { getNextSequence } from '../models/Counter.js';
import { env } from '../config/env.js';
import { ROLES } from '../utils/constants.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { validateBody } from '../middleware/validate.js';
import { authenticate, signAccessToken, signRefreshToken } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { recordAuditLog } from '../services/auditService.js';

const router = express.Router();

const registerCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email address is required'),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Valid 10-digit Indian mobile number is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  customerType: z
    .enum(['Individual', 'Foreign Individual', 'Organization', 'Foreign Organization'])
    .optional(),
  panNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'Invalid PAN format (e.g., ABCDE1234F)')
    .optional()
    .or(z.literal('')),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.nodeEnv === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

router.post(
  '/register',
  authLimiter,
  validateBody(registerCustomerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, mobile, password, customerType, panNumber } = req.body;
    const normalizedEmail = email.toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      name,
      email: normalizedEmail,
      mobile,
      passwordHash,
      role: ROLES.CUSTOMER,
    });

    const customerId = await getNextSequence('TRV-CUST', 5);
    const customer = await Customer.create({
      customerId,
      customerName: name,
      mobileNumber: mobile,
      emailId: normalizedEmail,
      panNumber: panNumber || undefined,
      customerType: customerType || 'Individual',
      userId: user._id,
      createdBy: user._id,
    });

    user.customerRef = customer._id;
    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    user.lastLoginAt = new Date();
    await user.save();

    await recordAuditLog({
      user,
      action: 'CUSTOMER_REGISTER',
      resourceType: 'User',
      resourceId: user._id,
      details: { customerId: customer.customerId, email: normalizedEmail },
      req,
    });

    res.cookie('refreshToken', refreshToken, cookieOptions);
    res.status(201).json({
      success: true,
      message: 'Customer account registered successfully.',
      data: {
        accessToken,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
          customerRef: customer._id,
          customerId: customer.customerId,
        },
      },
    });
  })
);

router.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+passwordHash +refreshTokenHash')
      .populate('employeeRef', 'employeeCode designation department')
      .populate('customerRef', 'customerId customerType');

    if (!user || !(await user.comparePassword(password))) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'Your account has been deactivated. Contact Administrator.');
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    user.lastLoginAt = new Date();
    await user.save();

    await recordAuditLog({
      user,
      action: 'USER_LOGIN',
      resourceType: 'User',
      resourceId: user._id,
      details: { role: user.role },
      req,
    });

    res.cookie('refreshToken', refreshToken, cookieOptions);
    res.json({
      success: true,
      message: 'Logged in successfully.',
      data: {
        accessToken,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
          employeeRef: user.employeeRef,
          customerRef: user.customerRef,
          lastLoginAt: user.lastLoginAt,
        },
      },
    });
  })
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!token) {
      throw new ApiError(401, 'Refresh token missing.');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtRefreshSecret);
    } catch {
      throw new ApiError(401, 'Invalid or expired refresh token.');
    }

    const user = await User.findById(decoded.sub).select('+refreshTokenHash');
    if (!user || !user.isActive || !user.refreshTokenHash) {
      throw new ApiError(401, 'Session invalid. Please log in again.');
    }

    const valid = await bcrypt.compare(token, user.refreshTokenHash);
    if (!valid) {
      throw new ApiError(401, 'Refresh token revoked.');
    }

    const accessToken = signAccessToken(user);
    const newRefreshToken = signRefreshToken(user);
    user.refreshTokenHash = await bcrypt.hash(newRefreshToken, 10);
    await user.save();

    res.cookie('refreshToken', newRefreshToken, cookieOptions);
    res.json({
      success: true,
      data: { accessToken },
    });
  })
);

router.post(
  '/logout',
  authenticate,
  asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(req.user._id, { refreshTokenHash: null });
    await recordAuditLog({
      user: req.user,
      action: 'USER_LOGOUT',
      resourceType: 'User',
      resourceId: req.user._id,
      req,
    });
    res.clearCookie('refreshToken');
    res.json({ success: true, message: 'Logged out successfully.' });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id)
      .select('-passwordHash -refreshTokenHash')
      .populate('employeeRef')
      .populate('customerRef');
    res.json({ success: true, data: { user } });
  })
);

router.post(
  '/change-password',
  authenticate,
  validateBody(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select('+passwordHash');
    const isMatch = await user.comparePassword(req.body.currentPassword);
    if (!isMatch) {
      throw new ApiError(400, 'Current password is incorrect.');
    }
    user.passwordHash = await User.hashPassword(req.body.newPassword);
    user.refreshTokenHash = null;
    await user.save();

    await recordAuditLog({
      user: req.user,
      action: 'PASSWORD_CHANGED',
      resourceType: 'User',
      resourceId: req.user._id,
      req,
    });

    res.json({ success: true, message: 'Password updated successfully.' });
  })
);

export default router;
