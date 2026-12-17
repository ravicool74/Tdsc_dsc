import React, { useEffect, useState } from 'react';
import { Upload, Download, Eye, CheckCircle, XCircle, RefreshCw, Loader2, X } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const CATEGORIES = [
  'PAN Card',
  'Aadhaar Proof',
  'Address Proof',
  'Identity Proof',
  'Photograph',
  'DSC Application',
  'Payment Receipt',
  'Other Documents',
];

export default function DocumentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isStaff = ['super_admin', 'admin', 'manager', 'employee'].includes(user?.role);

  const [documents, setDocuments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [uploadForm, setUploadForm] = useState({
    customerId: user?.customerRef?._id || user?.customerRef || '',
    category: 'PAN Card',
    file: null,
  });
  const [uploading, setUploading] = useState(false);

  const [verifyModal, setVerifyModal] = useState(null);
  const [verifyRemarks, setVerifyRemarks] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/documents', {
        params: { verificationStatus: statusFilter, category: categoryFilter, limit: 50 },
      });
      setDocuments(res.data?.data?.documents || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
    if (isStaff) {
      api.get('/customers?limit=100').then((r) => setCustomers(r.data?.data?.customers || [])).catch(() => {});
    }
  }, [statusFilter, categoryFilter]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadForm.file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('file', uploadForm.file);
    fd.append('category', uploadForm.category);
    if (uploadForm.customerId) fd.append('customerId', uploadForm.customerId);
    try {
      await api.post('/documents/upload', fd);
      toast.success('Document uploaded securely.');
      setUploadForm((p) => ({ ...p, file: null }));
      loadDocuments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleReplace = async (docId, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      await api.post(`/documents/${docId}/replace`, fd);
      toast.success('Document replaced (new version created).');
      loadDocuments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Replacement failed.');
    }
  };

  const handleVerify = async (status) => {
    if (!verifyModal) return;
    try {
      await api.patch(`/documents/${verifyModal._id}/verify`, {
        verificationStatus: status,
        verificationRemarks: verifyRemarks,
      });
      toast.success(`Document ${status}.`);
      setVerifyModal(null);
      setVerifyRemarks('');
      loadDocuments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed.');
    }
  };

  const openFile = async (doc, inline = false) => {
    try {
      const res = await api.get(`/documents/${doc._id}/download${inline ? '?inline=true' : ''}`, {
        responseType: 'blob',
      });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: doc.mimeType }));
      if (inline) {
        setPreviewDoc({ doc, url: blobUrl });
      } else {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = doc.originalName;
        a.click();
        window.URL.revokeObjectURL(blobUrl);
      }
    } catch {
      toast.error('Unable to retrieve document.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Document Management Vault</h2>
        <p className="text-sm text-slate-500">
          Central KYC repository with cloud-ready storage, preview, replacement & verification audit logs
        </p>
      </div>

      {/* Upload Bar */}
      <form
        onSubmit={handleUpload}
        className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 shadow-sm"
      >
        {isStaff && (
          <select
            required
            value={uploadForm.customerId}
            onChange={(e) => setUploadForm({ ...uploadForm, customerId: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white min-w-[200px]"
          >
            <option value="">-- Select Customer --</option>
            {customers.map((c) => (
              <option key={c._id} value={c._id}>
                {c.customerId} — {c.customerName}
              </option>
            ))}
          </select>
        )}
        <select
          value={uploadForm.category}
          onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
          className="text-xs flex-1"
        />
        <button
          type="submit"
          disabled={!uploadForm.file || uploading}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold"
        >
          <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload Document'}
        </button>
      </form>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Verification Status</option>
          <option value="Pending">Pending</option>
          <option value="Verified">Verified</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Document & Category</th>
                <th className="px-4 py-3">Customer / App</th>
                <th className="px-4 py-3">Size & Ver</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Loading documents...
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No documents found.
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{doc.category}</div>
                      <div className="text-xs text-slate-500">{doc.originalName}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold">{doc.customerId?.customerName || '-'}</div>
                      <div className="text-slate-500">{doc.applicationId?.applicationId || 'Profile Document'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {Math.round(doc.fileSize / 1024)} KB • v{doc.version}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={doc.verificationStatus} />
                      {doc.verificationRemarks && (
                        <div className="text-[11px] text-slate-500 mt-1">{doc.verificationRemarks}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => openFile(doc, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </button>
                      <button
                        onClick={() => openFile(doc, false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer">
                        <RefreshCw className="w-3.5 h-3.5" /> Replace
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => handleReplace(doc._id, e.target.files?.[0])}
                        />
                      </label>
                      {isStaff && (
                        <button
                          onClick={() => {
                            setVerifyModal(doc);
                            setVerifyRemarks(doc.verificationRemarks || '');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold"
                        >
                          Verify
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verify Modal */}
      {verifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Verify Document: {verifyModal.category}</h3>
            <p className="text-xs text-slate-500">{verifyModal.originalName}</p>
            <textarea
              rows={3}
              value={verifyRemarks}
              onChange={(e) => setVerifyRemarks(e.target.value)}
              placeholder="Enter verification remarks..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setVerifyModal(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => handleVerify('Rejected')}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                <XCircle className="w-4 h-4" /> Reject
              </button>
              <button
                onClick={() => handleVerify('Verified')}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                <CheckCircle className="w-4 h-4" /> Mark Verified
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3 border-b flex items-center justify-between">
              <div className="font-bold text-sm">{previewDoc.doc.originalName}</div>
              <button
                onClick={() => {
                  window.URL.revokeObjectURL(previewDoc.url);
                  setPreviewDoc(null);
                }}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 p-4 overflow-auto flex items-center justify-center">
              {previewDoc.doc.mimeType === 'application/pdf' ? (
                <iframe src={previewDoc.url} title="PDF Preview" className="w-full h-full rounded-xl bg-white" />
              ) : (
                <img src={previewDoc.url} alt={previewDoc.doc.originalName} className="max-h-full max-w-full rounded-xl shadow" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
