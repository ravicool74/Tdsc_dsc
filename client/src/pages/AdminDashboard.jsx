import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FileStack,
  CalendarClock,
  Clock,
  FileSearch,
  Loader2,
  CheckCircle2,
  XCircle,
  Award,
  IndianRupee,
  AlertCircle,
  UserPlus,
  FilePlus2,
  FolderCheck,
  UserCheck,
  CreditCard,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../api/client.js';

const CHART_COLORS = ['#1d4ed8', '#0284c7', '#0d9488', '#6366f1', '#f59e0b'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/admin-stats')
      .then((res) => setData(res.data?.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard metrics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-blue-700 gap-2">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="font-medium">Loading analytics dashboard...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
        {error}
      </div>
    );
  }

  const c = data?.cards || {};
  const charts = data?.charts || {};

  const kpiCards = [
    { label: 'Total Customers', value: c.totalCustomers || 0, icon: Users, color: 'text-blue-700 bg-blue-50' },
    { label: 'Total DSC Applications', value: c.totalApplications || 0, icon: FileStack, color: 'text-indigo-700 bg-indigo-50' },
    { label: "Today's Applications", value: c.todaysApplications || 0, icon: CalendarClock, color: 'text-sky-700 bg-sky-50' },
    { label: 'Pending Applications', value: c.pendingApplications || 0, icon: Clock, color: 'text-amber-700 bg-amber-50' },
    { label: 'Pending Doc Verification', value: c.pendingDocVerification || 0, icon: FileSearch, color: 'text-orange-700 bg-orange-50' },
    { label: 'Applications Under Process', value: c.underProcessApplications || 0, icon: Loader2, color: 'text-violet-700 bg-violet-50' },
    { label: 'Approved Applications', value: c.approvedApplications || 0, icon: CheckCircle2, color: 'text-teal-700 bg-teal-50' },
    { label: 'Rejected Applications', value: c.rejectedApplications || 0, icon: XCircle, color: 'text-rose-700 bg-rose-50' },
    { label: 'Completed Applications', value: c.completedApplications || 0, icon: Award, color: 'text-emerald-700 bg-emerald-50' },
    {
      label: 'Total Collection',
      value: `₹${Number(c.totalCollection || 0).toLocaleString('en-IN')}`,
      icon: IndianRupee,
      color: 'text-emerald-800 bg-emerald-50',
    },
    {
      label: 'Pending Payments',
      value: `₹${Number(c.pendingPayments || 0).toLocaleString('en-IN')}`,
      icon: AlertCircle,
      color: 'text-rose-800 bg-rose-50',
    },
  ];

  const quickActions = [
    { label: 'New Customer', to: '/customers?action=new', icon: UserPlus },
    { label: 'New DSC Application', to: '/products', icon: FilePlus2 },
    { label: 'Verify Documents', to: '/documents?status=Pending', icon: FolderCheck },
    { label: 'Assign Employee', to: '/applications?status=Submitted', icon: UserCheck },
    { label: 'Manage Payments', to: '/payments', icon: CreditCard },
    { label: 'Generate Reports', to: '/reports', icon: BarChart3 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Executive Admin Dashboard</h2>
          <p className="text-sm text-slate-500">
            Real-time DSC operations, verification pipeline, collections & employee KPIs
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          Quick Actions
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.label}
                to={qa.to}
                className="flex flex-col items-center justify-center gap-2 p-3 rounded-xl bg-blue-50/70 hover:bg-blue-700 text-blue-900 hover:text-white border border-blue-100 transition-colors text-center"
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-semibold">{qa.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 11 Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-medium text-slate-500">{card.label}</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{card.value}</div>
              </div>
              <div className={`p-3 rounded-xl ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* 5 Interactive Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Daily Applications</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.dailyApplications || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="applications" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Monthly Applications & Value</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyApplications || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="applications" stroke="#1d4ed8" strokeWidth={2.5} />
                <Line type="monotone" dataKey="revenue" stroke="#0d9488" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">DSC Sales Report (By Certificate Type)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.dscSalesReport || []}
                  dataKey="salesValue"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label
                >
                  {(charts.dscSalesReport || []).map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Employee Performance</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.employeePerformance || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="employeeName" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="totalAssigned" name="Assigned" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#059669" radius={[4, 4, 0, 0]} />
                <Bar dataKey="rejected" name="Rejected" fill="#e11d48" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm lg:col-span-2">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Payment Collection by Mode</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.paymentCollection || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="mode" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="collected" name="Collected (INR)" fill="#0284c7" radius={[6, 6, 0, 0]} />
                <Bar dataKey="pending" name="Pending Balance (INR)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
