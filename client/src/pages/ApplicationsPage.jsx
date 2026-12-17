import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Eye, UserCheck, Loader2 } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const STATUSES = [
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

export default function ApplicationsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [applications, setApplications] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [assignModal, setAssignModal] = useState(null);
  const [selectedEmpId, setSelectedEmpId] = useState('');

  const isManagerial = ['super_admin', 'admin', 'manager'].includes(user?.role);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/applications', {
        params: { search, status, limit: 50 },
      });
      setApplications(res.data?.data?.applications || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    if (isManagerial) {
      api
        .get('/users/employees')
        .then((res) => setEmployees(res.data?.data?.employees || []))
        .catch(() => {});
    }
  }, [status]);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedEmpId || !assignModal) return;
    try {
      await api.patch(`/applications/${assignModal._id}/assign`, { employeeId: selectedEmpId });
      toast.success('Employee assigned successfully.');
      setAssignModal(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">DSC Application Tracking</h2>
          <p className="text-sm text-slate-500">
            Track lifecycle from Draft to Completed, assign employees & review provider status
          </p>
        </div>
        <Link
          to={user?.role === 'customer' ? '/customer/apply' : '/products'}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
        >
          + New DSC Application
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadData()}
            placeholder="Search by Application ID, Applicant Name, PAN, Mobile or Provider Ref..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          onClick={loadData}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold"
        >
          Filter
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Application ID</th>
                <th className="px-4 py-3">Customer / Applicant</th>
                <th className="px-4 py-3">DSC Configuration</th>
                <th className="px-4 py-3">Assigned To</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Loading applications...
                  </td>
                </tr>
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No applications found matching criteria.
                  </td>
                </tr>
              ) : (
                applications.map((app) => (
                  <tr key={app._id} className="hover:bg-blue-50/30">
                    <td className="px-4 py-3">
                      <Link to={`/applications/${app._id}`} className="font-bold text-blue-700 hover:underline">
                        {app.applicationId}
                      </Link>
                      <div className="text-[11px] text-slate-500">{app.applicationMode}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {app.applicantDetails?.nameAsPerPan || app.customerId?.customerName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {app.customerId?.customerId} • {app.customerId?.mobileNumber}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold">
                        {app.selection?.certificateClass} {app.selection?.certificateType}
                      </div>
                      <div className="text-slate-500">
                        {app.selection?.validity} • {app.selection?.tokenType}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {app.assignedEmployeeId ? (
                        <span className="font-medium text-slate-800">
                          {app.assignedEmployeeId.fullName}
                        </span>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      ₹{(app.pricing?.totalAmount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Link
                        to={`/applications/${app._id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> Open
                      </Link>
                      {isManagerial && (
                        <button
                          onClick={() => {
                            setAssignModal(app);
                            setSelectedEmpId(app.assignedEmployeeId?._id || '');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold"
                        >
                          <UserCheck className="w-3.5 h-3.5" /> Assign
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

      {/* Assign Modal */}
      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleAssign} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Assign {assignModal.applicationId}
            </h3>
            <select
              required
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">-- Select DSC Employee --</option>
              {employees.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.employeeCode} — {e.fullName} ({e.designation})
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold"
              >
                Assign Employee
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
