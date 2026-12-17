import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import api from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';

const REPORT_TYPES = [
  { id: 'daily-applications', label: 'Daily Applications' },
  { id: 'monthly-applications', label: 'Monthly Applications' },
  { id: 'customer-wise', label: 'Customer-wise Applications' },
  { id: 'employee-wise', label: 'Employee-wise Applications' },
  { id: 'product-wise', label: 'Product-wise Applications' },
  { id: 'pending-applications', label: 'Pending Applications' },
  { id: 'completed-applications', label: 'Completed Applications' },
  { id: 'rejected-applications', label: 'Rejected Applications' },
  { id: 'daily-collection', label: 'Daily Collection' },
  { id: 'monthly-collection', label: 'Monthly Collection' },
  { id: 'outstanding-payments', label: 'Outstanding Payments' },
];

export default function ReportsPage() {
  const toast = useToast();
  const [type, setType] = useState('daily-applications');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadReport = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports', { params: { type, from, to } });
      setReport(res.data?.data);
    } catch {
      toast.error('Failed to generate report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [type]);

  const exportFile = async (format) => {
    try {
      const res = await api.get('/reports/export', {
        params: { type, format, from, to },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-report.${format}`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()}.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">MIS Reports & Exports</h2>
          <p className="text-sm text-slate-500">
            Generate real-time operational & financial reports and export to Excel or PDF
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => exportFile('xlsx')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Excel
          </button>
          <button
            onClick={() => exportFile('pdf')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold"
          >
            <FileText className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-xs font-semibold text-slate-600 mb-1">Report Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {REPORT_TYPES.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">From Date</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">To Date</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <button onClick={loadReport} className="px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold">
          Apply Filter
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-slate-900">
          {report?.title || 'Report Preview'}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                {(report?.columns || []).map((col) => (
                  <th key={col} className="px-4 py-3">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={report?.columns?.length || 4} className="py-10 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Generating report...
                  </td>
                </tr>
              ) : (report?.rows || []).length === 0 ? (
                <tr>
                  <td colSpan={report?.columns?.length || 4} className="py-10 text-center text-slate-500">
                    No records found for selected period.
                  </td>
                </tr>
              ) : (
                report.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-3 text-xs font-medium text-slate-800">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
