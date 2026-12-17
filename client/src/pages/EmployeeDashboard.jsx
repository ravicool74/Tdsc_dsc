import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Sparkles,
  Clock,
  FileWarning,
  CheckCircle2,
  XCircle,
  Loader2,
  UserPlus,
  FilePlus2,
} from 'lucide-react';
import api from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function EmployeeDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/employee-stats')
      .then((res) => setData(res.data?.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-blue-700 gap-2">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span>Loading employee workspace...</span>
      </div>
    );
  }

  const c = data?.cards || {};
  const statCards = [
    { label: 'My Assigned Applications', value: c.myAssignedApplications || 0, icon: ClipboardList, cls: 'bg-blue-50 text-blue-700' },
    { label: 'New Applications', value: c.newApplications || 0, icon: Sparkles, cls: 'bg-sky-50 text-sky-700' },
    { label: 'Pending Verification', value: c.pendingVerification || 0, icon: Clock, cls: 'bg-amber-50 text-amber-700' },
    { label: 'Documents Pending', value: c.documentsPending || 0, icon: FileWarning, cls: 'bg-orange-50 text-orange-700' },
    { label: 'Completed Applications', value: c.completedApplications || 0, icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-700' },
    { label: 'Rejected Applications', value: c.rejectedApplications || 0, icon: XCircle, cls: 'bg-rose-50 text-rose-700' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Employee Operations Workspace</h2>
          <p className="text-sm text-slate-500">
            {data?.employee
              ? `${data.employee.fullName} (${data.employee.employeeCode}) • ${data.employee.designation}`
              : 'Manage customer onboarding, document verification & DSC submissions'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/customers?action=new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50"
          >
            <UserPlus className="w-4 h-4 text-blue-700" /> Register Customer
          </Link>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
          >
            <FilePlus2 className="w-4 h-4" /> Create DSC Application
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between shadow-sm">
              <div>
                <div className="text-xs font-medium text-slate-500">{s.label}</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{s.value}</div>
              </div>
              <div className={`p-3 rounded-xl ${s.cls}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">My Assigned Applications</h3>
            <Link to="/applications" className="text-xs font-semibold text-blue-700 hover:underline">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Application ID</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Mode</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentAssigned || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500 text-xs">
                      No assigned applications yet.
                    </td>
                  </tr>
                ) : (
                  data.recentAssigned.map((app) => (
                    <tr key={app._id} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-semibold text-blue-700">
                        <Link to={`/applications/${app._id}`}>{app.applicationId}</Link>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900">{app.customerId?.customerName}</div>
                        <div className="text-xs text-slate-500">{app.customerId?.mobileNumber}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">{app.applicationMode}</td>
                      <td className="py-3">
                        <StatusBadge status={app.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Activity Log</h3>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {(data?.activityLogs || []).length === 0 ? (
              <p className="text-xs text-slate-500">No recent activities recorded.</p>
            ) : (
              data.activityLogs.map((log) => (
                <div key={log._id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                  <div className="font-semibold text-slate-800">{log.action.replace(/_/g, ' ')}</div>
                  <div className="text-slate-500 mt-0.5">
                    {log.resourceType} • {new Date(log.timestamp).toLocaleString('en-IN')}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
