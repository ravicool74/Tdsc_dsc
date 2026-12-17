import express from 'express';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import Application from '../models/Application.js';
import Payment from '../models/Payment.js';
import { ROLES } from '../utils/constants.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate, authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER));

const buildReportData = async (type, { from, to }) => {
  const dateFilter = {};
  if (from || to) {
    dateFilter.$gte = from ? new Date(from) : new Date('2020-01-01');
    dateFilter.$lte = to ? new Date(`${to}T23:59:59.999Z`) : new Date();
  }
  const appDateMatch = Object.keys(dateFilter).length ? { createdAt: dateFilter } : {};
  const payDateMatch = Object.keys(dateFilter).length ? { paymentDate: dateFilter } : {};

  switch (type) {
    case 'daily-applications': {
      const rows = await Application.aggregate([
        { $match: appDateMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            applications: { $sum: 1 },
            totalValue: { $sum: '$pricing.totalAmount' },
          },
        },
        { $sort: { _id: -1 } },
      ]);
      return {
        title: 'Daily Applications Report',
        columns: ['Date', 'Applications', 'Total Value (INR)'],
        rows: rows.map((r) => [r._id, r.applications, r.totalValue]),
      };
    }

    case 'monthly-applications': {
      const rows = await Application.aggregate([
        { $match: appDateMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            applications: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
            totalValue: { $sum: '$pricing.totalAmount' },
          },
        },
        { $sort: { _id: -1 } },
      ]);
      return {
        title: 'Monthly Applications Report',
        columns: ['Month', 'Total Applications', 'Completed', 'Total Value (INR)'],
        rows: rows.map((r) => [r._id, r.applications, r.completed, r.totalValue]),
      };
    }

    case 'customer-wise': {
      const rows = await Application.aggregate([
        { $match: appDateMatch },
        {
          $group: {
            _id: '$customerId',
            applications: { $sum: 1 },
            totalValue: { $sum: '$pricing.totalAmount' },
          },
        },
        {
          $lookup: {
            from: 'customers',
            localField: '_id',
            foreignField: '_id',
            as: 'customer',
          },
        },
        { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
        { $sort: { applications: -1 } },
      ]);
      return {
        title: 'Customer-wise Applications Report',
        columns: ['Customer ID', 'Customer Name', 'Mobile', 'Applications', 'Total Value (INR)'],
        rows: rows.map((r) => [
          r.customer?.customerId || '-',
          r.customer?.customerName || '-',
          r.customer?.mobileNumber || '-',
          r.applications,
          r.totalValue,
        ]),
      };
    }

    case 'employee-wise': {
      const rows = await Application.aggregate([
        { $match: appDateMatch },
        {
          $group: {
            _id: '$assignedEmployeeId',
            assigned: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
            rejected: { $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] } },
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
      ]);
      return {
        title: 'Employee-wise Applications Report',
        columns: ['Employee Code', 'Employee Name', 'Assigned', 'Completed', 'Rejected'],
        rows: rows.map((r) => [
          r.employee?.employeeCode || 'UNASSIGNED',
          r.employee?.fullName || 'Unassigned',
          r.assigned,
          r.completed,
          r.rejected,
        ]),
      };
    }

    case 'product-wise': {
      const rows = await Application.aggregate([
        { $match: appDateMatch },
        {
          $group: {
            _id: {
              userType: '$selection.userType',
              certificateType: '$selection.certificateType',
              validity: '$selection.validity',
            },
            count: { $sum: 1 },
            revenue: { $sum: '$pricing.totalAmount' },
          },
        },
        { $sort: { count: -1 } },
      ]);
      return {
        title: 'Product-wise Applications Report',
        columns: ['User Type', 'Certificate Type', 'Validity', 'Count', 'Revenue (INR)'],
        rows: rows.map((r) => [
          r._id.userType,
          r._id.certificateType,
          r._id.validity,
          r.count,
          r.revenue,
        ]),
      };
    }

    case 'pending-applications':
    case 'completed-applications':
    case 'rejected-applications': {
      const statusFilter =
        type === 'completed-applications'
          ? 'Completed'
          : type === 'rejected-applications'
            ? 'Rejected'
            : { $nin: ['Completed', 'Rejected', 'Cancelled'] };

      const apps = await Application.find({ ...appDateMatch, status: statusFilter })
        .populate('customerId', 'customerId customerName mobileNumber')
        .populate('assignedEmployeeId', 'fullName')
        .sort({ createdAt: -1 })
        .limit(500);

      return {
        title:
          type === 'completed-applications'
            ? 'Completed Applications Report'
            : type === 'rejected-applications'
              ? 'Rejected Applications Report'
              : 'Pending Applications Report',
        columns: ['Application ID', 'Customer', 'Mode', 'Certificate', 'Status', 'Assigned To', 'Amount (INR)'],
        rows: apps.map((a) => [
          a.applicationId,
          a.customerId?.customerName || '-',
          a.applicationMode,
          `${a.selection?.certificateType || ''} (${a.selection?.validity || ''})`,
          a.status,
          a.assignedEmployeeId?.fullName || 'Unassigned',
          a.pricing?.totalAmount || 0,
        ]),
      };
    }

    case 'daily-collection': {
      const rows = await Payment.aggregate([
        { $match: payDateMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$paymentDate' } },
            transactions: { $sum: 1 },
            collected: { $sum: '$amountPaid' },
            pending: { $sum: '$balanceAmount' },
          },
        },
        { $sort: { _id: -1 } },
      ]);
      return {
        title: 'Daily Payment Collection Report',
        columns: ['Date', 'Transactions', 'Collected (INR)', 'Pending Balance (INR)'],
        rows: rows.map((r) => [r._id, r.transactions, r.collected, r.pending]),
      };
    }

    case 'monthly-collection': {
      const rows = await Payment.aggregate([
        { $match: payDateMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$paymentDate' } },
            transactions: { $sum: 1 },
            collected: { $sum: '$amountPaid' },
            pending: { $sum: '$balanceAmount' },
          },
        },
        { $sort: { _id: -1 } },
      ]);
      return {
        title: 'Monthly Payment Collection Report',
        columns: ['Month', 'Transactions', 'Collected (INR)', 'Pending Balance (INR)'],
        rows: rows.map((r) => [r._id, r.transactions, r.collected, r.pending]),
      };
    }

    case 'outstanding-payments': {
      const payments = await Payment.find({ ...payDateMatch, balanceAmount: { $gt: 0 } })
        .populate('customerId', 'customerId customerName mobileNumber')
        .populate('applicationId', 'applicationId')
        .sort({ paymentDate: -1 })
        .limit(500);
      return {
        title: 'Outstanding Payments Report',
        columns: ['Receipt No', 'Application ID', 'Customer', 'Mobile', 'Total (INR)', 'Paid (INR)', 'Balance (INR)'],
        rows: payments.map((p) => [
          p.receiptNumber,
          p.applicationId?.applicationId || '-',
          p.customerId?.customerName || '-',
          p.customerId?.mobileNumber || '-',
          p.totalAmount,
          p.amountPaid,
          p.balanceAmount,
        ]),
      };
    }

    default:
      throw new ApiError(400, `Unknown report type: ${type}`);
  }
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { type = 'daily-applications', from, to } = req.query;
    const report = await buildReportData(type, { from, to });
    res.json({ success: true, data: report });
  })
);

router.get(
  '/export',
  asyncHandler(async (req, res) => {
    const { type = 'daily-applications', format = 'xlsx', from, to } = req.query;
    const report = await buildReportData(type, { from, to });

    if (format === 'xlsx') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Report');
      sheet.addRow(['TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED']);
      sheet.addRow([report.title]);
      sheet.addRow([`Generated: ${new Date().toLocaleString('en-IN')}`]);
      sheet.addRow([]);
      const headerRow = sheet.addRow(report.columns);
      headerRow.font = { bold: true };
      report.rows.forEach((r) => sheet.addRow(r));
      sheet.columns.forEach((col) => {
        col.width = 22;
      });

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${type}-report.xlsx"`);
      await workbook.xlsx.write(res);
      return res.end();
    }

    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${type}-report.pdf"`);
      doc.pipe(res);

      doc.fillColor('#0f3d7a').fontSize(14).text('TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED');
      doc.fillColor('#0f172a').fontSize(12).text(report.title);
      doc.fillColor('#64748b').fontSize(9).text(`Generated: ${new Date().toLocaleString('en-IN')}`);
      doc.moveDown(0.8);

      doc.fontSize(9).fillColor('#0f172a').text(report.columns.join('  |  '));
      doc.moveTo(40, doc.y).lineTo(790, doc.y).strokeColor('#cbd5e1').stroke();
      doc.moveDown(0.4);

      report.rows.forEach((row) => {
        doc.fontSize(8.5).text(row.map((v) => String(v ?? '')).join('  |  '));
      });

      doc.end();
      return;
    }

    throw new ApiError(400, 'Supported export formats: xlsx, pdf');
  })
);

export default router;
