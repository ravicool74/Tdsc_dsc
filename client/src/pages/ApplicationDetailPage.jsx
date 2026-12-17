import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Clock, Download, CheckCircle2, Loader2 } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const ALL_STATUSES = [
  'Draft',
  'Submitted',
  'Pending Document Verification',
  'Document Verified',
  'Pending Admin Approval',
  'Ready for Submission',
  'Submitted to Provider',
  'Provider Processing',
  'Approved',
  'Rejected',
  'Completed',
  'Cancelled',
];

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newStatus, setNewStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadDetail = () => {
    setLoading(true);
    api
      .get(`/applications/${id}`)
      .then((res) => {
        setData(res.data?.data);
        setNewStatus(res.data?.data?.application?.status || '');
      })
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load application.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await api.patch(`/applications/${id}/status`, { status: newStatus, remarks });
      toast.success(`Status updated to ${newStatus}.`);
      setRemarks('');
      loadDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed.');
    } finally {
      setUpdating(false);
    }
  };

  const downloadDoc = async (docId, filename) => {
    try {
      const res = await api.get(`/documents/${docId}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download document.');
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-blue-700">
        <Loader2 className="w-6 h-6 animate-spin inline mr-2" /> Loading application details...
      </div>
    );
  }

  const app = data?.application;
  if (!app) return null;

  const isStaff = ['super_admin', 'admin', 'manager', 'employee'].includes(user?.role);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/applications" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline mb-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Applications
          </Link>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-900">{app.applicationId}</h2>
            <StatusBadge status={app.status} />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Mode: {app.applicationMode} • Created {new Date(app.createdAt).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm grid sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2 font-bold text-sm text-slate-900 border-b pb-2">
              Applicant & Product Details
            </div>
            <div><span className="text-slate-500 block">Customer</span><strong>{app.customerId?.customerName} ({app.customerId?.customerId})</strong></div>
            <div><span className="text-slate-500 block">Name as per PAN</span><strong>{app.applicantDetails?.nameAsPerPan || '-'}</strong></div>
            <div><span className="text-slate-500 block">PAN / Mobile</span><strong className="font-mono">{app.applicantDetails?.panNumber || '-'}</strong> / {app.applicantDetails?.mobileNumber || app.customerId?.mobileNumber}</div>
            <div><span className="text-slate-500 block">Product</span><strong>{app.selection?.certificateClass} {app.selection?.certificateType} ({app.selection?.validity})</strong></div>
            <div><span className="text-slate-500 block">Token / Assisted</span><strong>{app.selection?.tokenType} • {app.selection?.assistedService}</strong></div>
            <div><span className="text-slate-500 block">Total Amount (incl. GST)</span><strong className="text-blue-800">₹{(app.pricing?.totalAmount || 0).toLocaleString('en-IN')}</strong></div>
            <div><span className="text-slate-500 block">Assigned Employee</span><strong>{app.assignedEmployeeId?.fullName || 'Unassigned'}</strong></div>
            <div>
              <span className="text-slate-500 block">Provider Reference ({app.providerWorkflow?.providerName})</span>
              <strong className="font-mono">{app.providerWorkflow?.providerReferenceId || 'Pending Manual/API Ref'}</strong>
            </div>
          </div>

          {/* Documents */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Documents ({data.documents?.length || 0})
            </h3>
            {(data.documents || []).length === 0 ? (
              <p className="text-xs text-slate-500">No documents uploaded for this application yet.</p>
            ) : (
              <div className="space-y-2">
                {data.documents.map((doc) => (
                  <div key={doc._id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 text-xs">
                    <div>
                      <div className="font-bold text-slate-800">{doc.category}</div>
                      <div className="text-slate-500">{doc.originalName} ({Math.round(doc.fileSize / 1024)} KB)</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={doc.verificationStatus} />
                      <button
                        onClick={() => downloadDoc(doc._id, doc.originalName)}
                        className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payments */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Payments ({data.payments?.length || 0})
            </h3>
            {(data.payments || []).length === 0 ? (
              <p className="text-xs text-slate-500">No payments recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {data.payments.map((p) => (
                  <div key={p._id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 text-xs">
                    <div>
                      <div className="font-bold">{p.receiptNumber} • {p.paymentMode}</div>
                      <div className="text-slate-500">Paid ₹{p.amountPaid} of ₹{p.totalAmount} (Bal: ₹{p.balanceAmount})</div>
                    </div>
                    <StatusBadge status={p.paymentStatus} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Status Update & History */}
        <div className="space-y-6">
          {isStaff && (
            <form onSubmit={handleStatusUpdate} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-700" /> Update Workflow Status
              </h3>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <textarea
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Add verification / processing remarks..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <button
                type="submit"
                disabled={updating}
                className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
              >
                {updating ? 'Updating...' : 'Update Status'}
              </button>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-700" /> Status History
            </h3>
            <div className="space-y-4">
              {(data.history || []).map((h) => (
                <div key={h._id} className="border-l-2 border-blue-600 pl-3 text-xs space-y-0.5">
                  <div className="font-bold text-slate-900">{h.newStatus}</div>
                  <div className="text-slate-500">
                    By {h.updatedByName} ({h.updatedByRole}) • {new Date(h.changedAt).toLocaleString('en-IN')}
                  </div>
                  {h.remarks && <div className="text-slate-700 italic">"{h.remarks}"</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
