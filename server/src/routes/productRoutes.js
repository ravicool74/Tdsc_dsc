import express from 'express';
import { z } from 'zod';
import Product from '../models/Product.js';
import SystemSetting from '../models/SystemSetting.js';
import { PRODUCT_OPTIONS, ROLES } from '../utils/constants.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { recordAuditLog } from '../services/auditService.js';

const router = express.Router();

const productSchema = z.object({
  sku: z.string().trim().min(3).max(60).toUpperCase(),
  name: z.string().trim().min(3).max(160),
  description: z.string().trim().max(500).optional().default(''),
  userType: z.enum(PRODUCT_OPTIONS.userTypes),
  certificateClass: z.enum(PRODUCT_OPTIONS.certificateClasses).default('Class III'),
  certificateType: z.enum(PRODUCT_OPTIONS.certificateTypes),
  validity: z.enum(PRODUCT_OPTIONS.validities),
  tokenType: z.enum(PRODUCT_OPTIONS.tokenTypes).default('Not Required'),
  assistedService: z.enum(PRODUCT_OPTIONS.assistedServices).default('Not Required'),
  ekycType: z.enum(PRODUCT_OPTIONS.ekycTypes).default('PAN Based'),
  bpCodeAvailable: z.enum(PRODUCT_OPTIONS.bpCodeOptions).default('No'),
  certificatePrice: z.number().min(0),
  tokenPrice: z.number().min(0).default(0),
  assistedServicePrice: z.number().min(0).default(0),
  gstRate: z.number().min(0).max(100).default(18),
  isActive: z.boolean().optional().default(true),
});

const calculateQuoteSchema = z.object({
  userType: z.enum(PRODUCT_OPTIONS.userTypes),
  certificateClass: z.enum(PRODUCT_OPTIONS.certificateClasses).default('Class III'),
  certificateType: z.enum(PRODUCT_OPTIONS.certificateTypes),
  validity: z.enum(PRODUCT_OPTIONS.validities),
  tokenType: z.enum(PRODUCT_OPTIONS.tokenTypes),
  assistedService: z.enum(PRODUCT_OPTIONS.assistedServices),
  ekycType: z.enum(PRODUCT_OPTIONS.ekycTypes),
  bpCodeAvailable: z.enum(PRODUCT_OPTIONS.bpCodeOptions).default('No'),
});

// Public / Portal options metadata
router.get('/options', (req, res) => {
  res.json({ success: true, data: PRODUCT_OPTIONS });
});

// Public / Portal active products catalog
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { userType, certificateType, validity, ekycType, includeInactive } = req.query;
    const filter = {};
    if (includeInactive !== 'true') filter.isActive = true;
    if (userType) filter.userType = userType;
    if (certificateType) filter.certificateType = certificateType;
    if (validity) filter.validity = validity;
    if (ekycType) filter.ekycType = ekycType;

    const products = await Product.find(filter).sort({ userType: 1, certificatePrice: 1 });
    res.json({ success: true, data: { products } });
  })
);

// Dynamic live Order Summary pricing calculator driven by DB products + system GST rate
router.post(
  '/calculate-price',
  validateBody(calculateQuoteSchema),
  asyncHandler(async (req, res) => {
    const sel = req.body;
    const settings = await SystemSetting.findOne({ key: 'global' });
    const defaultGstRate = settings?.pricingDefaults?.defaultGstRate ?? 18;

    // 1. Try exact or closest matching configured product in MongoDB
    let matchedProduct = await Product.findOne({
      isActive: true,
      userType: sel.userType,
      certificateClass: sel.certificateClass,
      certificateType: sel.certificateType,
      validity: sel.validity,
      ekycType: sel.ekycType,
    });

    if (!matchedProduct) {
      matchedProduct = await Product.findOne({
        isActive: true,
        userType: sel.userType,
        certificateType: sel.certificateType,
        validity: sel.validity,
      });
    }

    if (!matchedProduct) {
      matchedProduct = await Product.findOne({
        isActive: true,
        userType: sel.userType,
      });
    }

    // Dynamic base calculation if exact combination is customized from configurator options
    const validityMultiplier = sel.validity === '1 Year' ? 0.78 : sel.validity === '3 Years' ? 1.38 : 1;
    const typeAddon =
      sel.certificateType === 'Signing & Encryption'
        ? 550
        : sel.certificateType === 'Encryption'
          ? 250
          : 0;
    const userBase =
      sel.userType === 'Foreign Organization'
        ? 7200
        : sel.userType === 'Foreign Individual'
          ? 5200
          : sel.userType === 'Organization'
            ? 2400
            : 1450;

    const certificatePrice = matchedProduct
      ? matchedProduct.certificatePrice
      : Math.round((userBase + typeAddon) * validityMultiplier);

    const tokenPrice =
      sel.tokenType === 'Crypto Token' ? matchedProduct?.tokenPrice || 500 : 0;

    const assistedRates = {
      'Not Required': 0,
      Mini: 300,
      Assisted: 500,
      Pro: 800,
      'Pro Plus': 1200,
    };
    const assistedServicePrice = assistedRates[sel.assistedService] ?? 0;

    const subtotal = certificatePrice + tokenPrice + assistedServicePrice;
    const gstRate = matchedProduct?.gstRate ?? defaultGstRate;
    const gstAmount = Math.round((subtotal * gstRate) / 100);
    const totalAmount = subtotal + gstAmount;

    res.json({
      success: true,
      data: {
        matchedProductId: matchedProduct?._id || null,
        matchedSku: matchedProduct?.sku || 'CUSTOM-CONFIGURED',
        selection: sel,
        breakdown: {
          certificatePrice,
          tokenPrice,
          assistedServicePrice,
          subtotal,
          gstRate,
          gstAmount,
          totalAmount,
        },
      },
    });
  })
);

// Super Admin & Admin product/pricing management
router.post(
  '/',
  authenticate,
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  validateBody(productSchema),
  asyncHandler(async (req, res) => {
    const product = await Product.create({ ...req.body, updatedBy: req.user._id });
    await recordAuditLog({
      user: req.user,
      action: 'PRODUCT_CREATED',
      resourceType: 'Product',
      resourceId: product._id,
      details: { sku: product.sku, certificatePrice: product.certificatePrice },
      req,
    });
    res.status(201).json({ success: true, message: 'Product created.', data: { product } });
  })
);

router.patch(
  '/:id',
  authenticate,
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  validateBody(productSchema.partial()),
  asyncHandler(async (req, res) => {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedBy: req.user._id },
      { new: true, runValidators: true }
    );
    if (!product) throw new ApiError(404, 'Product not found.');

    await recordAuditLog({
      user: req.user,
      action: 'PRODUCT_UPDATED',
      resourceType: 'Product',
      resourceId: product._id,
      details: req.body,
      req,
    });
    res.json({ success: true, message: 'Product pricing updated.', data: { product } });
  })
);

router.delete(
  '/:id',
  authenticate,
  authorize(ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false, updatedBy: req.user._id },
      { new: true }
    );
    if (!product) throw new ApiError(404, 'Product not found.');
    res.json({ success: true, message: 'Product deactivated.' });
  })
);

export default router;
