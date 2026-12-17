import express from 'express';
import Customer from '../models/Customer.js';
import Application from '../models/Application.js';
import Payment from '../models/Payment.js';
import Document from '../models/Document.js';
import Employee from '../models/Employee.js';
import AuditLog from '../models/AuditLog.js';
import { ROLES, STAFF_ROLES } from '../utils/constants.js';
import { asyncHandler } from '../utils/apiError.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate);

// Admin / Manager / Super Admin Dashboard Analytics
router.get(
  '/admin-stats',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER),
  asyncHandler(async (req, res) => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
    fourteenDaysAgo.setHours(0, 0, 0, 0);

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      totalCustomers,
      totalApplications,
      todaysApplications,
      pendingApplications,
      pendingDocVerification,
      underProcessApplications,
      approvedApplications,
      rejectedApplications,
      completedApplications,
      paymentTotals,
      dailyAppChart,
      monthlyAppChart,
      salesByProduct,
      employeePerformance,
      paymentCollectionChart,
    ] = await Promise.all([
      Customer.countDocuments(),
      Application.countDocuments(),
      Application.countDocuments({ createdAt: { $gte: startOfToday } }),
      Application.countDocuments({
        status: { $in: ['Draft', 'Submitted', 'Pending Admin Approval'] },
      }),
      Application.countDocuments({ status: 'Pending Document Verification' }),
      Application.countDocuments({
        status: {
          $in: [
            'Document Verified',
            'Ready for Submission',
            'Submitted to Provider',
            'Provider Processing',
          ],
        },
      }),
      Application.countDocuments({ status: 'Approved' }),
      Application.countDocuments({ status: 'Rejected' }),
      Application.countDocuments({ status: 'Completed' }),
      Payment.aggregate([
        {
          $group: {
            _id: null,
            totalCollection: { $sum: '$amountPaid' },
            pendingPayments: { $sum: '$balanceAmount' },
          },
        },
      ]),
      Application.aggregate([
        { $match: { createdAt: { $gte: fourteenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Application.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 },
            revenue: { $sum: '$pricing.totalAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Application.aggregate([
        {
          $group: {
            _id: '$selection.certificateType',
            count: { $sum: 1 },
            salesValue: { $sum: '$pricing.totalAmount' },
          },
        },
      ]),
      Application.aggregate([
        { $match: { assignedEmployeeId: { $ne: null } } },
        {
          $group: {
            _id: '$assignedEmployeeId',
            totalAssigned: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
            },
            rejected: {
              $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] },
            },
          },
        },
        {
          $lookup: {
            from: 'employees',
            localField: '_id',
            foreignField: '_id',
            as: 'employee',
          },
        },
        { $unwind: { path: '$employee', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            employeeName: { $ifNull: ['$employee.fullName', 'Unassigned'] },
            totalAssigned: 1,
            completed: 1,
            rejected: 1,
          },
        },
      ]),
      Payment.aggregate([
        {
          $group: {
            _id: '$paymentMode',
            collected: { $sum: '$amountPaid' },
            pending: { $sum: '$balanceAmount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const financials = paymentTotals[0] || { totalCollection: 0, pendingPayments: 0 };

    res.json({
      success: true,
      data: {
        cards: {
          totalCustomers,
          totalApplications,
          todaysApplications,
          pendingApplications,
          pendingDocVerification,
          underProcessApplications,
          approvedApplications,
          rejectedApplications,
          completedApplications,
          totalCollection: financials.totalCollection,
          pendingPayments: financials.pendingPayments,
        },
        charts: {
          dailyApplications: dailyAppChart.map((d) => ({ date: d._id, applications: d.count })),
          monthlyApplications: monthlyAppChart.map((m) => ({
            month: m._id,
            applications: m.count,
            revenue: m.revenue,
          })),
          dscSalesReport: salesByProduct.map((s) => ({
            name: s._id || 'Other',
            count: s.count,
            salesValue: s.salesValue,
          })),
          employeePerformance,
          paymentCollection: paymentCollectionChart.map((p) => ({
            mode: p._id,
            collected: p.collected,
            pending: p.pending,
          })),
        },
      },
    });
  })
);

// Employee Dashboard Stats & Activity Log
router.get(
  '/employee-stats',
  authorize(...STAFF_ROLES),
  asyncHandler(async (req, res) => {
    const employee = req.user.employeeRef
      ? await Employee.findById(req.user.employeeRef)
      : await Employee.findOne({ userId: req.user._id });

    const empFilter = employee ? { assignedEmployeeId: employee._id } : { createdBy: req.user._id };

    const [
      assignedTotal,
      newApps,
      pendingVerification,
      completedApps,
      rejectedApps,
      docsPending,
      recentAssigned,
      activityLogs,
    ] = await Promise.all([
      Application.countDocuments(empFilter),
      Application.countDocuments({ ...empFilter, status: 'Submitted' }),
      Application.countDocuments({
        ...empFilter,
        status: { $in: ['Pending Document Verification', 'Document Verified', 'Pending Admin Approval'] },
      }),
      Application.countDocuments({ ...empFilter, status: 'Completed' }),
      Application.countDocuments({ ...empFilter, status: 'Rejected' }),
      Document.countDocuments({ verificationStatus: 'Pending', isReplaced: false }),
      Application.find(empFilter)
        .populate('customerId', 'customerId customerName mobileNumber')
        .sort({ updatedAt: -1 })
        .limit(8),
      AuditLog.find({ actorUserId: req.user._id }).sort({ timestamp: -1 }).limit(15),
    ]);

    res.json({
      success: true,
      data: {
        employee,
        cards: {
          myAssignedApplications: assignedTotal,
          newApplications: newApps,
          pendingVerification,
          documentsPending: docsPending,
          completedApplications: completedApps,
          rejectedApplications: rejectedApps,
        },
        recentAssigned,
        activityLogs,
      },
    });
  })
);

// Customer Dashboard Stats
router.get(
  '/customer-stats',
  asyncHandler(async (req, res) => {
    const customerId = req.user.customerRef;
    const [applications, payments, documents] = await Promise.all([
      Application.find({ customerId }).sort({ createdAt: -1 }),
      Payment.find({ customerId }).sort({ paymentDate: -1 }),
      Document.find({ customerId, isReplaced: false }).sort({ createdAt: -1 }),
    ]);

    const totalPaid = payments.reduce((sum, p) => sum + (p.amountPaid || 0), 0);
    const totalBalance = payments.reduce((sum, p) => sum + (p.balanceAmount || 0), 0);

    res.json({
      success: true,
      data: {
        summary: {
          totalApplications: applications.length,
          activeApplications: applications.filter(
            (a) => !['Completed', 'Cancelled', 'Rejected'].includes(a.status)
          ).length,
          completedApplications: applications.filter((a) => a.status === 'Completed').length,
          totalPaid,
          totalBalance,
          uploadedDocuments: documents.length,
        },
        applications: applications.slice(0, 5),
        payments: payments.slice(0, 5),
      },
    });
  })
);

export default router;
