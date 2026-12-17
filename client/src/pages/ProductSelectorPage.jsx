import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, IndianRupee } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProductSelectorPage({ onProceed }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [selection, setSelection] = useState({
    userType: 'Individual',
    certificateClass: 'Class III',
    certificateType: 'Signing',
    validity: '2 Years',
    tokenType: 'Crypto Token',
    assistedService: 'Not Required',
    ekycType: 'PAN Based',
    bpCodeAvailable: 'No',
  });

  const [quote, setQuote] = useState(null);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    setCalculating(true);
    api
      .post('/products/calculate-price', selection)
      .then((res) => setQuote(res.data?.data))
      .finally(() => setCalculating(false));
  }, [selection]);

  const handleProceed = () => {
    const payload = {
      selection,
      productId: quote?.matchedProductId || null,
      pricing: quote?.breakdown || {},
    };
    if (onProceed) {
      onProceed(payload);
      return;
    }
    if (!user) {
      navigate('/login');
      return;
    }
    if (selection.ekycType === 'PAN Based') {
      navigate('/apply/pan', { state: payload });
    } else {
      navigate('/apply/aadhaar', { state: payload });
    }
  };

  const b = quote?.breakdown || {
    certificatePrice: 0,
    tokenPrice: 0,
    assistedServicePrice: 0,
    subtotal: 0,
    gstRate: 18,
    gstAmount: 0,
    totalAmount: 0,
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* TDSC Centered Page Header matching reference */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800">
          Step 1 of 2 &bull; DSC Configuration
        </span>
        <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Please Select Our Product &amp; Services
        </h2>
        <p className="text-sm text-slate-600">
          Choose your DSC user type, class, certificate type, validity, token, eKYC mode, and assisted
          service before proceeding to the registration form.
        </p>
      </div>

      {/* TDSC Glass Selector Card */}
      <div className="tdsc-glass-card rounded-3xl p-4 sm:p-7">
        <div className="bg-[#f1f5f9] border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6">
          <div className="text-center pb-3 border-b border-slate-300/80 italic font-bold text-slate-800 text-base">
            Please Select Our Product &amp; Services
          </div>

          {/* Row 1: 4 columns */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                User Type <span className="text-rose-600">*</span>
              </label>
              <select
                value={selection.userType}
                onChange={(e) => setSelection({ ...selection, userType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              >
                <option value="Individual">Individual</option>
                <option value="Foreign Individual">Foreign Individual</option>
                <option value="Organization">Organization</option>
                <option value="Foreign Organization">Foreign Organization</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Class Type</label>
              <select
                value={selection.certificateClass}
                onChange={(e) => setSelection({ ...selection, certificateClass: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              >
                <option value="Class III">Class III</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Certificate Types <span className="text-rose-600">*</span>
              </label>
              <select
                value={selection.certificateType}
                onChange={(e) => setSelection({ ...selection, certificateType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              >
                <option value="Signing">Signing</option>
                <option value="Signing & Encryption">Signing &amp; Encryption</option>
                <option value="Encryption">Encryption</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Validity <span className="text-rose-600">*</span>
              </label>
              <select
                value={selection.validity}
                onChange={(e) => setSelection({ ...selection, validity: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              >
                <option value="1 Year">1 Year</option>
                <option value="2 Years">2 Years</option>
                <option value="3 Years">3 Years</option>
              </select>
            </div>
          </div>

          {/* Row 2: Token, Assisted, BP Code, Live Price Pill */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Token Type</label>
              <select
                value={selection.tokenType}
                onChange={(e) => setSelection({ ...selection, tokenType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              >
                <option value="Not Required">Not Required</option>
                <option value="Crypto Token">Crypto Token</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Assisted Service</label>
              <select
                value={selection.assistedService}
                onChange={(e) => setSelection({ ...selection, assistedService: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              >
                <option value="Not Required">Not Required</option>
                <option value="Mini">Mini</option>
                <option value="Assisted">Assisted</option>
                <option value="Pro">Pro</option>
                <option value="Pro Plus">Pro Plus</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">BP Code</label>
              <select
                value={selection.bpCodeAvailable}
                onChange={(e) => setSelection({ ...selection, bpCodeAvailable: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              >
                <option value="No">No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>

            <div>
              <div className="tdsc-price-pill inline-flex items-center gap-1 px-5 py-2.5 rounded-full text-sm font-extrabold">
                <span>Price:</span>
                <IndianRupee className="w-4 h-4" />
                <span>{calculating ? '...' : b.totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Row 3: Select eKYC Type */}
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <span className="text-xs font-bold text-slate-800">Select eKYC Type:</span>
            {['PAN Based', 'Aadhaar Online', 'Aadhaar Offline'].map((ekyc) => (
              <label
                key={ekyc}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold cursor-pointer transition-colors ${
                  selection.ekycType === ekyc
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-900'
                    : 'bg-white border-slate-300 text-slate-700 hover:border-emerald-400'
                }`}
              >
                <input
                  type="radio"
                  name="ekycType"
                  checked={selection.ekycType === ekyc}
                  onChange={() => setSelection({ ...selection, ekycType: ekyc })}
                  className="accent-[#00a63e]"
                />
                <span>{ekyc}</span>
              </label>
            ))}
          </div>

          {/* Live Order Summary Breakdown */}
          <div className="bg-white rounded-2xl border border-emerald-200 p-4 sm:p-5 grid sm:grid-cols-6 gap-3 text-xs items-center">
            <div>
              <span className="text-slate-500 block">Certificate Price</span>
              <strong className="text-slate-900 text-sm">₹{b.certificatePrice.toLocaleString('en-IN')}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Token Price</span>
              <strong className="text-slate-900 text-sm">₹{b.tokenPrice.toLocaleString('en-IN')}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Assisted Service</span>
              <strong className="text-slate-900 text-sm">₹{b.assistedServicePrice.toLocaleString('en-IN')}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Validity</span>
              <strong className="text-slate-900 text-sm">{selection.validity}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">GST ({b.gstRate}%)</span>
              <strong className="text-slate-900 text-sm">₹{b.gstAmount.toLocaleString('en-IN')}</strong>
            </div>
            <div className="sm:text-right">
              <span className="text-emerald-700 font-bold block">Total Payable</span>
              <strong className="text-lg font-extrabold text-[#00a63e]">
                ₹{calculating ? '...' : b.totalAmount.toLocaleString('en-IN')}
              </strong>
            </div>
          </div>

          {/* Bottom Proceed Button */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-[11px] text-slate-500">
              SKU: <span className="font-mono font-semibold">{quote?.matchedSku || 'STANDARD'}</span> •
              Admin-configured pricing &amp; GST
            </div>
            <button
              type="button"
              onClick={handleProceed}
              className="tdsc-btn-green inline-flex items-center gap-2 px-7 py-3 rounded-full text-sm font-bold"
            >
              <span>Proceed (Next)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
