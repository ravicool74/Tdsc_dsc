import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, CheckCircle2, CreditCard, PhoneCall, ArrowRight, Loader2 } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ProductSelectorPage from './ProductSelectorPage.jsx';
import PanApplicationPage from './PanApplicationPage.jsx';
import AadhaarApplicationPage from './AadhaarApplicationPage.jsx';

export function CustomerDashboardPage() {
  const { user, publicConfig } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/customer-stats')
      .then((res) => setData(res.data?.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-12 text-center text-blue-700">
        <Loader2 className="w-6 h-6 animate-spin inline mr-2" /> Loading your customer portal...
      </div>
    );
  }

  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="text-xs uppercase tracking-wider text-blue-200 font-bold">
            Customer Self-Service Portal
          </div>
          <h2 className="text-2xl font-extrabold mt-1">Welcome, {user?.name}</h2>
          <p className="text-sm text-blue-100 mt-1">
            Apply for Class III Digital Signatures, upload KYC documents, track status & download receipts.
          </p>
        </div>
        <Link
          to="/customer/apply"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-blue-900 font-bold text-sm shadow hover:bg-blue-50 shrink-0"
        >
          Apply for New DSC <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Total Applications</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{s.totalApplications || 0}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">In Progress</div>
          <div className="text-2xl font-bold text-blue-700 mt-1">{s.activeApplications || 0}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Completed DSCs</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{s.completedApplications || 0}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Total Paid / Balance</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            ₹{s.totalPaid || 0} <span className="text-xs text-rose-600 font-medium">(Bal: ₹{s.totalBalance || 0})</span>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-700" /> Recent DSC Applications
            </h3>
            <Link to="/applications" className="text-xs font-semibold text-blue-700 hover:underline">
              View All
            </Link>
          </div>
          {(data?.applications || []).length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              You have not submitted any DSC applications yet. Click "Apply for New DSC" to begin.
            </p>
          ) : (
            <div className="space-y-2">
              {data.applications.map((a) => (
                <Link
                  key={a._id}
                  to={`/applications/${a._id}`}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-blue-50/40 text-xs"
                >
                  <div>
                    <div className="font-bold text-blue-700">{a.applicationId}</div>
                    <div className="text-slate-500">
                      {a.selection?.certificateClass} {a.selection?.certificateType} ({a.selection?.validity})
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <PhoneCall className="w-4 h-4 text-blue-700" /> Customer Support
          </h3>
          <p className="text-xs text-slate-600">
            Need help with DSC eKYC, crypto token drivers, or eTender verification? Reach our dedicated helpdesk:
          </p>
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-100 text-xs space-y-1">
            <div><strong>Company:</strong> {publicConfig.companyName}</div>
            <div><strong>Support Email:</strong> {publicConfig.supportEmail}</div>
            <div><strong>Helpline:</strong> {publicConfig.supportPhone}</div>
          </div>
          <div className="flex flex-col gap-2">
            <Link to="/payments" className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 hover:underline">
              <CreditCard className="w-4 h-4" /> Download Payment Receipts
            </Link>
            <Link to="/customer/profile" className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 hover:underline">
              <CheckCircle2 className="w-4 h-4" /> Complete KYC Profile
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CustomerWizardPage() {
  const [step, setStep] = useState(1);
  const [config, setConfig] = useState(null);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs sm:text-sm font-bold">
          <span className={`px-3 py-1 rounded-full ${step === 1 ? 'bg-blue-700 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
            Step 1: Select DSC Product
          </span>
          <span className="text-slate-300">→</span>
          <span className={`px-3 py-1 rounded-full ${step === 2 ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
            Step 2: Applicant Form & Documents
          </span>
        </div>
        {step === 2 && (
          <button
            onClick={() => setStep(1)}
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            ← Change Product Configuration
          </button>
        )}
      </div>

      {step === 1 && (
        <ProductSelectorPage
          onProceed={(payload) => {
            setConfig(payload);
            setStep(2);
          }}
        />
      )}

      {step === 2 && config && (
        config.selection?.ekycType === 'PAN Based' ? (
          <PanApplicationPage presetConfig={config} />
        ) : (
          <AadhaarApplicationPage presetConfig={config} />
        )
      )}
    </div>
  );
}

export function CustomerProfilePage() {
  const { user } = useAuth();
  const toast = useToast();
  const customerId = user?.customerRef?._id || user?.customerRef;
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!customerId) return;
    api.get(`/customers/${customerId}`).then((res) => setForm(res.data?.data?.customer));
  }, [customerId]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/customers/${customerId}`, {
        customerName: form.customerName,
        fatherOrHusbandName: form.fatherOrHusbandName,
        alternateMobileNumber: form.alternateMobileNumber,
        panNumber: form.panNumber,
        address: form.address,
        city: form.city,
        district: form.district,
        state: form.state,
        pinCode: form.pinCode,
      });
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="p-6 text-sm text-slate-500">Loading profile...</div>;

  return (
    <div className="max-w-3xl bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      <div>
        <div className="text-xs font-bold text-blue-700">{form.customerId}</div>
        <h2 className="text-xl font-bold text-slate-900">Complete Your Customer Profile</h2>
      </div>
      <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-semibold mb-1">Full Name</label>
          <input value={form.customerName || ''} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Father / Husband Name</label>
          <input value={form.fatherOrHusbandName || ''} onChange={(e) => setForm({ ...form, fatherOrHusbandName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div>
          <label className="block font-semibold mb-1">PAN Number</label>
          <input maxLength={10} value={form.panNumber || ''} onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded-xl border border-slate-300 uppercase" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Alternate Mobile</label>
          <input value={form.alternateMobileNumber || ''} onChange={(e) => setForm({ ...form, alternateMobileNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-semibold mb-1">Address</label>
          <input value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div>
          <label className="block font-semibold mb-1">City</label>
          <input value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div>
          <label className="block font-semibold mb-1">District</label>
          <input value={form.district || ''} onChange={(e) => setForm({ ...form, district: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div>
          <label className="block font-semibold mb-1">State</label>
          <input value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div>
          <label className="block font-semibold mb-1">PIN Code</label>
          <input maxLength={6} value={form.pinCode || ''} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div className="sm:col-span-2 pt-2">
          <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold">
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
