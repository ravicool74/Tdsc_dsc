import React from 'react';

const COLOR_MAP = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  'Pending Document Verification': 'bg-amber-50 text-amber-800 border-amber-200',
  'Document Verified': 'bg-cyan-50 text-cyan-800 border-cyan-200',
  'Pending Admin Approval': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'Ready for Submission': 'bg-violet-50 text-violet-800 border-violet-200',
  'Submitted to Provider': 'bg-sky-50 text-sky-800 border-sky-200',
  'Provider Processing': 'bg-purple-50 text-purple-800 border-purple-200',
  Approved: 'bg-teal-50 text-teal-800 border-teal-200',
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Cancelled: 'bg-gray-100 text-gray-600 border-gray-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Partial: 'bg-orange-50 text-orange-800 border-orange-200',
  Paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Verified: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export default function StatusBadge({ status }) {
  const cls = COLOR_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {status}
    </span>
  );
}
