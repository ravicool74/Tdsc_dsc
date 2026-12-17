import React, { useEffect, useState } from 'react';
import { Workflow, AlertTriangle, CheckCircle2, RefreshCw, Send, Loader2 } from 'lucide-react';
import api from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function ProviderPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [manualModal, setManualModal] = useState(null);
  const [refForm, setRefForm] = useState({
    providerReferenceId: '',
    providerStatus: 'Submitted via Approved Manual Portal',
    newApplicationStatus: 'Submitted to Provider',
    remarks: '',
  });

  const loadOverview = () => {
    setLoading(true);
    api
      .get('/provider/prodigisign/overview')
      .then((res) => setData(res.data?.data))
      .catch(() => toast.error('Failed to load ProDigiSign workflow overview.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleManualEntry = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/provider/prodigisign/manual-reference/${manualModal._id}`, refForm);
      toast.success('Manual provider reference recorded.');
      setManualModal(null);
      setRefForm({
        providerReferenceId: '',
        providerStatus: 'Submitted via Approved Manual Portal',
        newApplicationStatus: 'Submitted to Provider',
        remarks: '',
      });
      loadOverview();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save provider reference.');
    }
  };

  const handleApiSubmitAttempt = async (appId) => {
    try {
      const res = await api.post(`/provider/prodigisign/submit/${appId}`);
      toast.info(res.data?.message);
      loadOverview();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission check failed.');
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-blue-700">
        <Loader2 className="w-6 h-6 animate-spin inline mr-2" /> Loading ProDigiSign workflow...
      </div>
    );
  }

  const info = data?.statusInfo || {};

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">ProDigiSign Provider Integration</h2>
        <p className="text-sm text-slate-500">
          Approved manual provider processing queue, reference tracking & future API synchronization logs
        </p>
      </div>

      {/* Honest Integration Status Banner */}
      <div
        className={`p-5 rounded-2xl border text-xs space-y-2 ${
          info.apiConfigured
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : 'bg-amber-50 border-amber-300 text-amber-950'
        }`}
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          {info.apiConfigured ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-700" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-700" />
          )}
          <span>
            Active Mode: {info.mode} —{' '}
            {info.apiConfigured
              ? 'Authorized API Connected'
              : 'Manual Approved Workflow (Official API Credentials Not Configured)'}
          </span>
        </div>
        <p>{info.documentationNote}</p>
      </div>

      {/* Ready for Submission Queue */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Workflow className="w-4 h-4 text-blue-700" />
          Ready for Submission Queue ({data?.readyQueue?.length || 0})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Application ID</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.readyQueue || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                    No applications currently waiting in "Ready for Submission".
                  </td>
                </tr>
              ) : (
                data.readyQueue.map((app) => (
                  <tr key={app._id}>
                    <td className="px-4 py-3 font-bold text-blue-700">{app.applicationId}</td>
                    <td className="px-4 py-3 text-xs">{app.customerId?.customerName}</td>
                    <td className="px-4 py-3 text-xs">
                      {app.selection?.certificateType} ({app.selection?.validity})
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={app.status} /></td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => setManualModal(app)}
                        className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
                      >
                        Record Manual Ref
                      </button>
                      {info.apiConfigured && (
                        <button
                          onClick={() => handleApiSubmitAttempt(app._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <Send className="w-3.5 h-3.5" /> Submit API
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

      {/* Sync & Audit Logs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-3">Provider Integration & Sync Logs</h3>
        <div className="space-y-2">
          {(data?.syncLogs || []).length === 0 ? (
            <p className="text-xs text-slate-500">No provider sync logs recorded yet.</p>
          ) : (
            data.syncLogs.map((log) => (
              <div key={log._id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="font-bold text-slate-900">{log.applicationId?.applicationId || '-'}</span>
                  <span className="mx-2 text-slate-400">•</span>
                  <span className="font-semibold text-blue-700">{log.action}</span>
                  {log.providerReferenceId && (
                    <span className="ml-2 font-mono bg-white px-2 py-0.5 rounded border">
                      Ref: {log.providerReferenceId}
                    </span>
                  )}
                  {log.errorMessage && <div className="text-rose-700 mt-0.5">{log.errorMessage}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 font-semibold">
                    {log.status}
                  </span>
                  <span className="text-slate-500">{new Date(log.createdAt).toLocaleString('en-IN')}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Manual Ref Modal */}
      {manualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleManualEntry} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold">Record Manual Provider Reference</h3>
            <p className="text-xs text-slate-500">Application: {manualModal.applicationId}</p>
            <div>
              <label className="block text-xs font-semibold mb-1">Provider Reference ID *</label>
              <input
                required
                value={refForm.providerReferenceId}
                onChange={(e) => setRefForm({ ...refForm, providerReferenceId: e.target.value })}
                placeholder="e.g., PDS-2026-100234"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Application Workflow Status</label>
              <select
                value={refForm.newApplicationStatus}
                onChange={(e) => setRefForm({ ...refForm, newApplicationStatus: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Submitted to Provider">Submitted to Provider</option>
                <option value="Provider Processing">Provider Processing</option>
                <option value="Approved">Approved</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Provider Status Note</label>
              <input
                value={refForm.providerStatus}
                onChange={(e) => setRefForm({ ...refForm, providerStatus: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setManualModal(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                Save Reference
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
