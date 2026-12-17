import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import TdscHeader from '../components/TdscHeader.jsx';

export default function RegisterPage() {
  const { registerCustomer, publicConfig } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    panNumber: '',
    customerType: 'Individual',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await registerCustomer(form);
      toast.success('Registration successful! Welcome to Triveni DSC Customer Portal.');
      navigate('/customer');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen tdsc-mint-bg flex flex-col">
      <TdscHeader showBackHome />

      <div className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="max-w-lg w-full tdsc-glass-card rounded-3xl p-6 sm:p-8">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00a63e] hover:underline mb-4">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
          </Link>
          <div className="flex items-center gap-3 mb-6">
            <div className="tdsc-logo-box w-12 h-12 rounded-xl p-1 shrink-0 overflow-hidden">
              <img src="/tdsc-logo.png" alt="TDSC Logo" className="w-full h-full object-contain rounded-full" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[#00a63e]" /> Customer Registration
              </h1>
              <p className="text-xs text-slate-500">{publicConfig.companyName}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name / Entity Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number (10 Digits) *</label>
                <input
                  type="tel"
                  required
                  pattern="[6-9][0-9]{9}"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Type</label>
                <select
                  value={form.customerType}
                  onChange={(e) => setForm({ ...form, customerType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-600 outline-none"
                >
                  <option value="Individual">Individual</option>
                  <option value="Organization">Organization</option>
                  <option value="Foreign Individual">Foreign Individual</option>
                  <option value="Foreign Organization">Foreign Organization</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PAN Number (Optional)</label>
                <input
                  type="text"
                  maxLength={10}
                  value={form.panNumber}
                  onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
                  placeholder="ABCDE1234F"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm uppercase focus:ring-2 focus:ring-emerald-600 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password (min 8 chars) *</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="tdsc-btn-green w-full py-3 rounded-full font-bold text-sm"
            >
              {submitting ? 'Creating Account...' : 'Register & Continue'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
