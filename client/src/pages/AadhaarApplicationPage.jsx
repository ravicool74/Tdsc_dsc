import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ShieldAlert, Fingerprint, Smartphone, FileArchive, Lock } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function AadhaarApplicationPage({ presetConfig = null }) {
  const { user } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const initialState = presetConfig || location.state || {};

  const [tab, setTab] = useState(
    initialState.selection?.ekycType === 'Aadhaar Offline' ? 'OFFLINE' : 'OTP'
  );
  const [integrationStatus, setIntegrationStatus] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState(user?.customerRef?._id || user?.customerRef || '');

  // A. Aadhaar Offline
  const [xmlFile, setXmlFile] = useState(null);
  const [shareCode, setShareCode] = useState('');
  const [offlineConsent, setOfflineConsent] = useState(false);

  // B. Aadhaar OTP
  const [otpAadhaar, setOtpAadhaar] = useState('');
  const [language, setLanguage] = useState('English');
  const [otpCaptcha, setOtpCaptcha] = useState('');
  const [otpValue, setOtpValue] = useState('');
  const [otpConsent, setOtpConsent] = useState(false);

  // C. Aadhaar BIO
  const [bioAadhaar, setBioAadhaar] = useState('');
  const [bioCaptcha, setBioCaptcha] = useState('');
  const [bioConsent, setBioConsent] = useState(false);

  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    api
      .get('/applications/aadhaar/integration-status')
      .then((res) => setIntegrationStatus(res.data?.data))
      .catch(() => {});

    if (user?.role !== 'customer') {
      api
        .get('/customers?limit=100')
        .then((res) => setCustomers(res.data?.data?.customers || []))
        .catch(() => {});
    }
  }, [user]);

  const handleIntegrationAction = async (method, consentGiven) => {
    setStatusMessage('');
    if (!consentGiven) {
      toast.error('Please accept the UIDAI Aadhaar consent checkbox first.');
      return;
    }
    try {
      const res = await api.post('/applications/aadhaar/initiate', { method, consentGiven });
      toast.success(res.data?.message);
    } catch (err) {
      const msg = err.response?.data?.message || 'Verification Integration Not Configured';
      setStatusMessage(msg);
      toast.error(msg);
    }
  };

  const saveComplianceDraft = async (mode, aadhaarOrVid, consentGiven) => {
    if (!customerId) {
      toast.error('Please select a customer first.');
      return;
    }
    if (!consentGiven) {
      toast.error('Consent checkbox is mandatory.');
      return;
    }
    try {
      const res = await api.post('/applications', {
        customerId,
        applicationMode: mode,
        action: 'DRAFT',
        selection: initialState.selection,
        aadhaarRequest: {
          method:
            mode === 'AADHAAR_OFFLINE'
              ? 'OFFLINE_XML'
              : mode === 'AADHAAR_OTP'
                ? 'OTP'
                : 'BIOMETRIC',
          aadhaarOrVid,
          language,
          consentGiven,
        },
        remarks: 'Saved safely with masked reference; awaiting authorized UIDAI integration.',
      });
      toast.success(
        `Draft ${res.data?.data?.application?.applicationId} saved safely (no OTP/biometrics stored).`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save draft.');
    }
  };

  const activeConfig =
    tab === 'OFFLINE'
      ? integrationStatus?.offlineXml
      : tab === 'OTP'
        ? integrationStatus?.otp
        : integrationStatus?.biometric;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800">
          Aadhaar Based eKYC Application
        </span>
        <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Aadhaar Based DSC Application
        </h2>
        <p className="text-sm text-slate-600">
          UIDAI-compliant verification architecture — Offline XML, Aadhaar OTP &amp; Registered Device (RD) Biometric
        </p>
      </div>

      {/* Compliance Banner */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-1.5">
        <div className="flex items-center gap-2 font-bold text-sm">
          <ShieldAlert className="w-5 h-5 text-amber-700" />
          <span>
            {activeConfig?.statusText || 'Verification Integration Not Configured'}
          </span>
        </div>
        <p>
          Per UIDAI & CCA compliance guidelines, Aadhaar authentication requires an authorized AUA/KUA
          license and certified Registered Device (RD) service. This platform never fakes OTP/biometric
          verification and never stores Aadhaar OTPs, plain share codes, or raw biometric data.
        </p>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold">
          {statusMessage}
        </div>
      )}

      {/* Customer selector for staff */}
      {user?.role !== 'customer' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Select Customer (for Draft Record)</label>
          <select
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">-- Choose Registered Customer --</option>
            {customers.map((c) => (
              <option key={c._id} value={c._id}>
                {c.customerId} — {c.customerName} ({c.mobileNumber})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* 3 Option Tabs */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { id: 'OFFLINE', label: 'A. Aadhaar Offline', icon: FileArchive },
          { id: 'OTP', label: 'B. Aadhaar OTP', icon: Smartphone },
          { id: 'BIO', label: 'C. Aadhaar BIO', icon: Fingerprint },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center justify-center gap-2 p-3.5 rounded-2xl border text-xs sm:text-sm font-bold transition-all ${
                active
                  ? 'tdsc-btn-green border-[#00a63e]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        {tab === 'OFFLINE' && (
          <>
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900">A. Aadhaar Offline Paperless eKYC</h3>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                {integrationStatus?.offlineXml?.statusText || 'Verification Integration Not Configured'}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Aadhaar XML / ZIP Upload
                </label>
                <input
                  type="file"
                  accept=".xml,.zip"
                  onChange={(e) => setXmlFile(e.target.files?.[0] || null)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  4-Digit XML Share Code (Not stored in DB)
                </label>
                <input
                  type="password"
                  maxLength={4}
                  value={shareCode}
                  onChange={(e) => setShareCode(e.target.value)}
                  placeholder="••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <label className="flex items-start gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={offlineConsent}
                onChange={(e) => setOfflineConsent(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I voluntarily consent to share my UIDAI Offline Aadhaar XML for Class III DSC issuance
                verification by TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED.
              </span>
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleIntegrationAction('OFFLINE_XML', offlineConsent)}
                className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
              >
                Proceed
              </button>
              <button
                type="button"
                onClick={() => saveComplianceDraft('AADHAAR_OFFLINE', xmlFile?.name || '', offlineConsent)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50"
              >
                Save Integration-Ready Draft
              </button>
            </div>
          </>
        )}

        {tab === 'OTP' && (
          <>
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900">B. Aadhaar OTP Authentication</h3>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                {integrationStatus?.otp?.statusText || 'Verification Integration Not Configured'}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Aadhaar Number or Virtual ID (VID)
                </label>
                <input
                  maxLength={16}
                  value={otpAadhaar}
                  onChange={(e) => setOtpAadhaar(e.target.value)}
                  placeholder="12-digit Aadhaar or 16-digit VID"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Language Selection</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Marathi">Marathi</option>
                  <option value="Tamil">Tamil</option>
                  <option value="Telugu">Telugu</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Security Captcha</label>
                <div className="flex gap-2">
                  <div className="px-4 py-2 rounded-xl bg-slate-100 border border-slate-300 text-xs font-mono text-slate-500 flex items-center">
                    <Lock className="w-3.5 h-3.5 mr-1.5" /> UIDAI Gateway Required
                  </div>
                  <input
                    value={otpCaptcha}
                    onChange={(e) => setOtpCaptcha(e.target.value)}
                    placeholder="Captcha"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">OTP Verification</label>
                <input
                  value={otpValue}
                  onChange={(e) => setOtpValue(e.target.value)}
                  placeholder="6-digit OTP (Never stored)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <label className="flex items-start gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={otpConsent}
                onChange={(e) => setOtpConsent(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I provide my explicit consent for UIDAI Aadhaar OTP authentication for Digital Signature
                eKYC verification.
              </span>
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleIntegrationAction('OTP', otpConsent)}
                className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
              >
                Send OTP
              </button>
              <button
                type="button"
                onClick={() => handleIntegrationAction('OTP', otpConsent)}
                className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
              >
                Verify OTP
              </button>
              <button
                type="button"
                onClick={() => saveComplianceDraft('AADHAAR_OTP', otpAadhaar, otpConsent)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50"
              >
                Save Integration-Ready Draft
              </button>
            </div>
          </>
        )}

        {tab === 'BIO' && (
          <>
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900">C. Aadhaar Biometric (RD Service)</h3>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                {integrationStatus?.biometric?.statusText || 'Verification Integration Not Configured'}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Aadhaar Number or Virtual ID (VID)
                </label>
                <input
                  maxLength={16}
                  value={bioAadhaar}
                  onChange={(e) => setBioAadhaar(e.target.value)}
                  placeholder="12-digit Aadhaar or 16-digit VID"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  RD Service Device Status
                </label>
                <div className="px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-sm font-semibold text-slate-700">
                  {integrationStatus?.biometric?.rdDeviceStatus || 'Not Configured'}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Security Captcha</label>
                <input
                  value={bioCaptcha}
                  onChange={(e) => setBioCaptcha(e.target.value)}
                  placeholder="Enter Captcha"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Verification Status</label>
                <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-sm font-semibold text-amber-900">
                  {integrationStatus?.biometric?.statusText || 'Verification Integration Not Configured'}
                </div>
              </div>
            </div>
            <label className="flex items-start gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={bioConsent}
                onChange={(e) => setBioConsent(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I consent to UIDAI Biometric Authentication via an authorized Registered Device (RD) service.
                Raw biometric data is never stored.
              </span>
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleIntegrationAction('BIOMETRIC', bioConsent)}
                className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
              >
                Capture Fingerprint
              </button>
              <button
                type="button"
                onClick={() => saveComplianceDraft('AADHAAR_BIO', bioAadhaar, bioConsent)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50"
              >
                Save Integration-Ready Draft
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
