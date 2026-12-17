import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, Lock, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function TdscHeader({ showBackHome = false }) {
  const { publicConfig } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        <Link to="/login" className="flex items-center gap-3 min-w-0">
          <div className="tdsc-logo-box w-14 h-14 rounded-2xl flex items-center justify-center p-1 shrink-0 overflow-hidden">
            <img
              src="/tdsc-logo.png"
              alt="TRIVENI DSC & eTender Service Logo"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm md:text-base font-extrabold text-slate-900 tracking-tight truncate">
              TRIVENI DSC AND ETENDER SERVICE PVT. LTD.
            </div>
            <div className="text-xs font-semibold text-[#00a63e] truncate">
              eTender Services Pvt. Ltd.
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-5 text-sm font-semibold text-slate-700">
          <Link to="/login" className="hover:text-[#00a63e] transition-colors">
            Home
          </Link>
          <Link to="/products" className="hover:text-[#00a63e] transition-colors">
            Services &amp; Pricing
          </Link>
          <a
            href={publicConfig.mainWebsiteUrl}
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#00a63e] transition-colors"
          >
            Main Website
          </a>
          <a
            href="/login#employee-login-box"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200"
          >
            <Lock className="w-3.5 h-3.5" /> Employee Login
          </a>
          {showBackHome ? (
            <Link
              to="/login"
              className="tdsc-btn-green inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
            </Link>
          ) : (
            <a
              href="/login#customer-login-box"
              className="tdsc-btn-green inline-flex items-center px-5 py-2.5 rounded-full text-xs font-bold"
            >
              Customer Login
            </a>
          )}
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2.5 text-sm font-semibold">
          <Link to="/login" onClick={() => setMobileOpen(false)} className="block py-1.5 text-slate-700">
            Home
          </Link>
          <Link to="/products" onClick={() => setMobileOpen(false)} className="block py-1.5 text-slate-700">
            Services &amp; Pricing
          </Link>
          <a
            href={publicConfig.mainWebsiteUrl}
            target="_blank"
            rel="noreferrer"
            className="block py-1.5 text-slate-700"
          >
            Main Website
          </a>
          <div className="pt-2 flex flex-col gap-2">
            <Link
              to="/register"
              onClick={() => setMobileOpen(false)}
              className="tdsc-btn-green text-center py-2.5 rounded-full text-xs font-bold"
            >
              Register Customer
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
