import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  ArrowRight,
  Globe,
  ShieldCheck,
  UserCheck,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import TdscHeader from '../components/TdscHeader.jsx';

const STAFF_DEV_ACCOUNTS = [
  { label: 'Super Admin', email: 'superadmin@trivenidsc.com' },
  { label: 'Admin', email: 'admin@trivenidsc.com' },
  { label: 'Manager', email: 'manager@trivenidsc.com' },
  { label: 'DSC Employee', email: 'employee1@trivenidsc.com' },
];

export default function LoginPage() {
  const { login, logout, publicConfig } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Separate state for Customer Login Box
  const [custEmail, setCustEmail] = useState('');
  const [custPassword, setCustPassword] = useState('');
  const [custSubmitting, setCustSubmitting] = useState(false);

  // Separate state for Employee / Staff Login Box
  const [empEmail, setEmpEmail] = useState('');
  const [empPassword, setEmpPassword] = useState('');
  const [empSubmitting, setEmpSubmitting] = useState(false);

  const handleCustomerLogin = async (e) => {
    e.preventDefault();
    setCustSubmitting(true);
    try {
      const user = await login(custEmail, custPassword);
      if (user.role !== 'customer') {
        await logout();
        toast.error('Staff accounts must sign in using the Employee / Admin Login box.');
        return;
      }
      toast.success(`Welcome back, ${user.name}`);
      navigate('/customer');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Customer login failed. Please check credentials.');
    } finally {
      setCustSubmitting(false);
    }
  };

  const handleEmployeeLogin = async (e) => {
    e.preventDefault();
    setEmpSubmitting(true);
    try {
      const user = await login(empEmail, empPassword);
      if (user.role === 'customer') {
        await logout();
        toast.error('Customer accounts must sign in using the Customer Login box.');
        return;
      }
      toast.success(`Welcome back, ${user.name}`);
      if (['super_admin', 'admin', 'manager'].includes(user.role)) {
        navigate('/admin');
      } else {
        navigate('/employee');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Employee login failed. Please check credentials.');
    } finally {
      setEmpSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen tdsc-mint-bg flex flex-col">
      <TdscHeader />

      <main className="flex-1 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl w-full mx-auto space-y-10">
          {/* Top Hero Section matching TDSC website look */}
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-[#00a63e]" />
                <span>Digital Signature Certificate Portal</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                <span className="block text-[#00a63e] mb-1">Your One-Stop Solution for</span>
                Digital Signatures, DSC Applications &amp; eTenders
              </h1>

              <p className="text-slate-600 text-base sm:text-lg leading-relaxed max-w-2xl">
                {publicConfig.companyName} — Centralized Digital Signature Certificate (DSC)
                application, customer onboarding, document verification, payment collection, and
                compliance tracking platform.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/products"
                  className="tdsc-btn-green inline-flex items-center gap-2 px-6 py-3.5 rounded-full font-bold text-sm"
                >
                  <span>Select DSC Product &amp; Apply</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href={publicConfig.mainWebsiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/85 hover:bg-white border border-slate-200 text-slate-800 font-semibold text-sm shadow-sm"
                >
                  <Globe className="w-4 h-4 text-[#00a63e]" />
                  <span>Visit {publicConfig.mainWebsiteUrl.replace(/^https?:\/\//, '')}</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1 text-xs sm:text-sm font-semibold text-slate-700">
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#00a63e]" />
                  Government Approved Class III
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#00a63e]" />
                  1000+ Happy Clients
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#00a63e]" />
                  Fast PAN &amp; eKYC Processing
                </span>
              </div>
            </div>

            {/* Right Highlight Card */}
            <div className="lg:col-span-5 tdsc-glass-card rounded-3xl p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="tdsc-logo-box w-14 h-14 rounded-2xl p-1 shrink-0 overflow-hidden">
                  <img
                    src="/tdsc-logo.png"
                    alt="TDSC Logo"
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Why Choose TDSC</h2>
                  <p className="text-xs text-[#00a63e] font-semibold">
                    TRIVENI DSC &amp; eTENDER SERVICE PRIVATE LIMITED
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Professional expertise, fast Class III DSC issuance, secure document vault on
                Cloudflare R2, and real-time application tracking from one centralized portal.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                  <div className="text-2xl font-extrabold text-[#00a63e]">5+</div>
                  <div className="text-xs font-semibold text-slate-600">Years Experience</div>
                </div>
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                  <div className="text-2xl font-extrabold text-[#00a63e]">99%</div>
                  <div className="text-xs font-semibold text-slate-600">Success Rate</div>
                </div>
              </div>
            </div>
          </div>

          {/* TWO SEPARATE LOGIN BOXES: Customer Login & Employee Login */}
          <div className="grid md:grid-cols-2 gap-6 items-stretch">
            {/* BOX 1: CUSTOMER LOGIN */}
            <section
              id="customer-login-box"
              className="tdsc-glass-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between border-t-4 border-t-[#00a63e]"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-200/80">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-[#00a63e] flex items-center justify-center shrink-0">
                      <UserCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-900">Customer Login</h2>
                      <p className="text-xs text-slate-500">
                        Apply for DSC, upload KYC docs, track status &amp; download receipts
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold shrink-0">
                    Customer Portal
                  </span>
                </div>

                <form onSubmit={handleCustomerLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Customer Email ID
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type="email"
                        required
                        value={custEmail}
                        onChange={(e) => setCustEmail(e.target.value)}
                        placeholder="customer@example.com"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type="password"
                        required
                        value={custPassword}
                        onChange={(e) => setCustPassword(e.target.value)}
                        placeholder="Enter customer password"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={custSubmitting}
                    className="tdsc-btn-green w-full py-3 rounded-full font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <span>{custSubmitting ? 'Signing in...' : 'Customer Sign In'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="mt-4 text-center text-sm text-slate-600">
                  New customer?{' '}
                  <Link to="/register" className="text-[#00a63e] font-bold hover:underline">
                    Create Customer Account
                  </Link>
                </div>
              </div>

              {import.meta.env.DEV && (
                <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase text-emerald-800">
                    Dev Demo (Pass: Triveni@2026)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCustEmail('customer@trivenidsc.com');
                      setCustPassword('Triveni@2026');
                    }}
                    className="px-3 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold border border-emerald-200"
                  >
                    Fill Demo Customer
                  </button>
                </div>
              )}
            </section>

            {/* BOX 2: EMPLOYEE / STAFF LOGIN */}
            <section
              id="employee-login-box"
              className="tdsc-glass-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between border-t-4 border-t-slate-800"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-200/80">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                      <Briefcase className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-900">Employee Login</h2>
                      <p className="text-xs text-slate-500">
                        Authorized staff, Manager, Admin &amp; Super Admin operations sign-in
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-slate-200 text-slate-800 text-[11px] font-bold shrink-0">
                    Staff Portal
                  </span>
                </div>

                <form onSubmit={handleEmployeeLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Official Staff Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type="email"
                        required
                        value={empEmail}
                        onChange={(e) => setEmpEmail(e.target.value)}
                        placeholder="staff@trivenidsc.com"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-slate-700 focus:border-slate-700 outline-none text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type="password"
                        required
                        value={empPassword}
                        onChange={(e) => setEmpPassword(e.target.value)}
                        placeholder="Enter staff password"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-slate-700 focus:border-slate-700 outline-none text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={empSubmitting}
                    className="w-full py-3 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-colors disabled:opacity-60"
                  >
                    <span>{empSubmitting ? 'Signing in...' : 'Employee / Admin Sign In'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="mt-4 text-center text-xs text-slate-500">
                  Restricted to authorized TRIVENI DSC staff, managers &amp; administrators.
                </div>
              </div>

              {import.meta.env.DEV && (
                <div className="mt-5 pt-4 border-t border-slate-200">
                  <div className="text-[11px] font-bold uppercase text-slate-600 mb-2">
                    Dev Demo Staff Logins (Pass: Triveni@2026)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STAFF_DEV_ACCOUNTS.map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        onClick={() => {
                          setEmpEmail(acc.email);
                          setEmpPassword('Triveni@2026');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold border border-slate-200"
                      >
                        {acc.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
