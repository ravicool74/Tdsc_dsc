import React, { useEffect, useState } from 'react';
import { Plus, Printer, Download, Loader2, X } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function PaymentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isStaff = ['super_admin', 'admin', 'manager', 'employee'].includes(user?.role);

  const [payments, setPayments] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  const [form, setForm] = useState({
    applicationId: '',
    applicationFee: 1650,
    tokenFee: 500,
    assistedServiceFee: 0,
    gstRate: 18,
    discount: 0,
    amountPaid: 2537,
    paymentMode: 'UPI',
    transactionReference: '',
    remarks: '',
  });

  const loadPayments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/payments', { params: { limit: 50 } });
      setPayments(res.data?.data?.payments || []);
    } catch {
      toast.error('Failed to load payments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
    if (isStaff) {
      api.get('/applications?limit=100').then((r) => setApplications(r.data?.data?.applications || [])).catch(() => {});
    }
  }, []);

  const onSelectApp = (appId) => {
    const app = applications.find((a) => a._id === appId);
    if (!app) {
      setForm((p) => ({ ...p, applicationId: appId }));
      return;
    }
    const p = app.pricing || {};
    setForm((prev) => ({
      ...prev,
      applicationId: appId,
      applicationFee: p.certificatePrice || 0,
      tokenFee: p.tokenPrice || 0,
      assistedServiceFee: p.assistedServicePrice || 0,
      gstRate: p.gstRate ?? 18,
      discount: p.discount || 0,
      amountPaid: p.totalAmount || 0,
    }));
  };

  const taxable = Math.max(
    0,
    Number(form.applicationFee) + Number(form.tokenFee) + Number(form.assistedServiceFee) - Number(form.discount)
  );
  const gstAmount = Math.round((taxable * Number(form.gstRate)) / 100);
  const computedTotal = taxable + gstAmount;

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/payments', {
        ...form,
        applicationFee: Number(form.applicationFee),
        tokenFee: Number(form.tokenFee),
        assistedServiceFee: Number(form.assistedServiceFee),
        gstRate: Number(form.gstRate),
        discount: Number(form.discount),
        amountPaid: Number(form.amountPaid),
      });
      toast.success('Payment recorded and receipt generated.');
      setModalOpen(false);
      loadPayments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record payment.');
    }
  };

  const viewPrintableReceipt = async (paymentId) => {
    try {
      const res = await api.get(`/payments/${paymentId}/receipt`);
      setReceiptData(res.data?.data);
    } catch {
      toast.error('Unable to load receipt.');
    }
  };

  const downloadPdfReceipt = async (paymentId, receiptNo) => {
    try {
      const res = await api.get(`/payments/${paymentId}/receipt/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${receiptNo}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download PDF receipt.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Payment Management</h2>
          <p className="text-sm text-slate-500">
            Track DSC fees, token charges, GST, partial/full settlements & printable receipts
          </p>
        </div>
        {isStaff && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Record Payment
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Receipt No</th>
                <th className="px-4 py-3">Customer / App</th>
                <th className="px-4 py-3">Mode & Ref</th>
                <th className="px-4 py-3">Total / Paid / Bal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Receipts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Loading payments...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No payment transactions recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-bold text-blue-700">{p.receiptNumber}</div>
                      <div className="text-xs text-slate-500">
                        {new Date(p.paymentDate).toLocaleDateString('en-IN')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-slate-900">{p.customerId?.customerName || '-'}</div>
                      <div className="text-slate-500">{p.applicationId?.applicationId || '-'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold">{p.paymentMode}</div>
                      <div className="text-slate-500 font-mono">{p.transactionReference || '-'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-bold">Total: ₹{p.totalAmount}</div>
                      <div className="text-emerald-700">Paid: ₹{p.amountPaid}</div>
                      {p.balanceAmount > 0 && <div className="text-rose-600">Bal: ₹{p.balanceAmount}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => viewPrintableReceipt(p._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold"
                      >
                        <Printer className="w-3.5 h-3.5" /> Print
                      </button>
                      <button
                        onClick={() => downloadPdfReceipt(p._id, p.receiptNumber)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" /> PDF
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleRecordPayment} className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-lg font-bold">Record DSC Payment</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Application *</label>
                <select
                  required
                  value={form.applicationId}
                  onChange={(e) => onSelectApp(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="">-- Select DSC Application --</option>
                  {applications.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.applicationId} — {a.customerId?.customerName} (₹{a.pricing?.totalAmount})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Application Fee</label>
                <input type="number" value={form.applicationFee} onChange={(e) => setForm({ ...form, applicationFee: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Token Fee</label>
                <input type="number" value={form.tokenFee} onChange={(e) => setForm({ ...form, tokenFee: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Assisted Service Fee</label>
                <input type="number" value={form.assistedServiceFee} onChange={(e) => setForm({ ...form, assistedServiceFee: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Discount</label>
                <input type="number" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block font-semibold mb-1">GST (%)</label>
                <input type="number" value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Computed Total (incl. GST)</label>
                <input readOnly value={`₹${computedTotal}`} className="w-full px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Amount Paid *</label>
                <input type="number" required value={form.amountPaid} onChange={(e) => setForm({ ...form, amountPaid: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Payment Mode *</label>
                <select value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Online Payment">Online Payment</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Transaction Reference / UTR</label>
                <input value={form.transactionReference} onChange={(e) => setForm({ ...form, transactionReference: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">Save & Generate Receipt</button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-8 space-y-5 shadow-2xl">
            <div className="text-center border-b pb-4">
              <div className="text-lg font-extrabold text-blue-900">{receiptData.company.name}</div>
              <div className="text-xs text-slate-500">{receiptData.company.email} • {receiptData.company.phone}</div>
              <div className="mt-2 text-sm font-bold uppercase tracking-widest text-slate-800">Payment Receipt</div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><strong>Receipt No:</strong> {receiptData.payment.receiptNumber}</div>
              <div><strong>Date:</strong> {new Date(receiptData.payment.paymentDate).toLocaleDateString('en-IN')}</div>
              <div><strong>Customer:</strong> {receiptData.payment.customerId?.customerName}</div>
              <div><strong>Application ID:</strong> {receiptData.payment.applicationId?.applicationId}</div>
              <div><strong>Payment Mode:</strong> {receiptData.payment.paymentMode}</div>
              <div><strong>Reference:</strong> {receiptData.payment.transactionReference || 'N/A'}</div>
            </div>
            <div className="border-t border-b py-3 space-y-1.5 text-xs">
              <div className="flex justify-between"><span>Application Fee</span><span>₹{receiptData.payment.applicationFee}</span></div>
              <div className="flex justify-between"><span>Token Fee</span><span>₹{receiptData.payment.tokenFee}</span></div>
              <div className="flex justify-between"><span>Assisted Service Fee</span><span>₹{receiptData.payment.assistedServiceFee}</span></div>
              <div className="flex justify-between"><span>Discount</span><span>- ₹{receiptData.payment.discount}</span></div>
              <div className="flex justify-between"><span>GST ({receiptData.payment.gstRate}%)</span><span>₹{receiptData.payment.gstAmount}</span></div>
              <div className="flex justify-between font-bold text-sm pt-2 border-t"><span>Total Amount</span><span>₹{receiptData.payment.totalAmount}</span></div>
              <div className="flex justify-between font-bold text-emerald-700"><span>Amount Paid</span><span>₹{receiptData.payment.amountPaid}</span></div>
              <div className="flex justify-between font-bold text-rose-700"><span>Balance Amount</span><span>₹{receiptData.payment.balanceAmount}</span></div>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button onClick={() => setReceiptData(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-semibold">Close</button>
              <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                <Printer className="w-4 h-4" /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
