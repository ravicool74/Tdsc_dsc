import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FileCheck2, Eye, Save, Send, ShieldAlert, UploadCloud, ArrowLeft } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function PanApplicationPage({ presetConfig = null, onSubmitted = null }) {
  const { user } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const initialState = presetConfig || location.state || {};

  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState(user?.customerRef?._id || user?.customerRef || '');
  const [selection, setSelection] = useState(
    initialState.selection || {
      userType: 'Individual',
      certificateClass: 'Class III',
      certificateType: 'Signing',
      validity: '2 Years',
      tokenType: 'Crypto Token',
      assistedService: 'Not Required',
      ekycType: 'PAN Based',
      bpCodeAvailable: 'No',
    }
  );
  const [pricing, setPricing] = useState(initialState.pricing || null);
  const [productId] = useState(initialState.productId || null);

  const [form, setForm] = useState({
    nameAsPerPan: '',
    gender: '',
    dateOfBirth: '',
    panNumber: '',
    emailId: '',
    mobileNumber: '',
    ekycId: '',
    ekycPin: '',
    bpCodeAvailable: selection.bpCodeAvailable === 'Yes',
    bpCode: '',
    fullAddress: '',
    pinCode: '',
    city: '',
    state: '',
  });
  const [showPin, setShowPin] = useState(false);

  const [docs, setDocs] = useState({
    addressProof: null,
    identityProof: null,
    photograph: null,
    optionalDoc: null,
  });
  const [photoPreview, setPhotoPreview] = useState('');
  const [draggingPhoto, setDraggingPhoto] = useState(false);
  const [remarks, setRemarks] = useState('');

  const [previewOpen, setPreviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);

  useEffect(() => {
    if (user?.role !== 'customer') {
      api
        .get('/customers?limit=100')
        .then((res) => setCustomers(res.data?.data?.customers || []))
        .catch(() => {});
    } else if (user?.customerRef) {
      const cId = user.customerRef._id || user.customerRef;
      setCustomerId(cId);
      api
        .get(`/customers/${cId}`)
        .then((res) => {
          const c = res.data?.data?.customer;
          if (c) {
            setForm((prev) => ({
              ...prev,
              nameAsPerPan: prev.nameAsPerPan || c.customerName || '',
              panNumber: prev.panNumber || c.panNumber || '',
              emailId: prev.emailId || c.emailId || '',
              mobileNumber: prev.mobileNumber || c.mobileNumber || '',
              fullAddress: prev.fullAddress || c.address || '',
              pinCode: prev.pinCode || c.pinCode || '',
              city: prev.city || c.city || '',
              state: prev.state || c.state || '',
            }));
          }
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    api
      .post('/products/calculate-price', selection)
      .then((res) => setPricing(res.data?.data?.breakdown))
      .catch(() => {});
  }, [selection]);

  const handlePhotoFile = (file) => {
    if (!file) return;
    setDocs((prev) => ({ ...prev, photograph: file }));
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const validateForm = () => {
    const errs = [];
    if (!customerId) errs.push('Select or link a Customer');
    if (!form.nameAsPerPan.trim()) errs.push('Name as per PAN is required');
    if (!form.gender) errs.push('Gender is required');
    if (!form.dateOfBirth) errs.push('Date of Birth is required');
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(form.panNumber)) errs.push('Valid 10-character PAN Number required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.emailId)) errs.push('Valid Email ID required');
    if (!/^[6-9]\d{9}$/.test(form.mobileNumber)) errs.push('Valid 10-digit Mobile Number required');
    if (!form.fullAddress.trim()) errs.push('Full Address is required');
    if (!/^\d{6}$/.test(form.pinCode)) errs.push('Valid 6-digit PIN Code required');
    if (!form.city.trim()) errs.push('City is required');
    if (!form.state.trim()) errs.push('State is required');

    setValidationErrors(errs);
    if (errs.length === 0) {
      toast.success('All PAN application fields validated successfully.');
    } else {
      toast.error(errs[0]);
    }
    return errs.length === 0;
  };

  const uploadAttachments = async (applicationId) => {
    const pairs = [
      ['Address Proof', docs.addressProof],
      ['Identity Proof', docs.identityProof],
      ['Photograph', docs.photograph],
      ['Other Documents', docs.optionalDoc],
    ];
    for (const [category, file] of pairs) {
      if (!file) continue;
      const fd = new FormData();
      fd.append('file', file);
      fd.append('customerId', customerId);
      fd.append('applicationId', applicationId);
      fd.append('category', category);
      await api.post('/documents/upload', fd);
    }
  };

  const submitApplication = async (action) => {
    if (action === 'SUBMIT' && !validateForm()) return;
    if (!customerId) {
      toast.error('Please select a customer before saving.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/applications', {
        customerId,
        productId,
        applicationMode: 'PAN_BASED',
        action,
        selection: {
          ...selection,
          ekycType: 'PAN Based',
          bpCodeAvailable: form.bpCodeAvailable ? 'Yes' : 'No',
        },
        applicantDetails: form,
        pricing: pricing || undefined,
        remarks,
      });

      const app = res.data?.data?.application;
      await uploadAttachments(app._id);

      toast.success(res.data?.message || 'PAN DSC Application saved.');
      if (onSubmitted) {
        onSubmitted(app);
      } else {
        navigate(`/applications/${app._id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* TDSC Centered Form Title Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800">
          PAN Based eKYC Application
        </span>
        <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          DSC PAN Based Registration
        </h2>
        <p className="text-sm text-slate-600">
          Complete your Class III Digital Signature Certificate application and submit directly to our TDSC
          processing team.
        </p>
      </div>

      {/* Security compliance notice */}
      <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
        <ShieldAlert className="w-4 h-4 text-[#00a63e] shrink-0 mt-0.5" />
        <div>
          <strong>Security Policy:</strong> Sensitive OTPs, plaintext eKYC PINs, and passwords are never persisted
          in database application records.
        </div>
      </div>

      {validationErrors.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
          <div className="font-bold mb-1">Please resolve the following fields:</div>
          <ul className="list-disc pl-5 space-y-0.5">
            {validationErrors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Main TDSC Form Card */}
      <div className="tdsc-glass-card rounded-3xl p-5 sm:p-8 space-y-7">
        {/* Top Selection Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
          <span className="font-semibold text-emerald-900">
            User: <strong>{selection.userType}</strong> &bull; eKYC: <strong>PAN Based</strong>
          </span>
          <Link
            to={user?.role === 'customer' ? '/customer/apply' : '/products'}
            className="inline-flex items-center gap-1 font-bold text-[#00a63e] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Change Product / Service
          </Link>
        </div>

        {/* 1. Certificate Configuration */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-emerald-900">1. Certificate Configuration</h3>
            <div className="tdsc-price-pill px-4 py-1.5 rounded-full text-sm font-extrabold">
              Price: ₹{(pricing?.totalAmount ?? 0).toLocaleString('en-IN')}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {user?.role !== 'customer' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Customer *</label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-600 outline-none"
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

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Certificate Class *</label>
              <input
                readOnly
                value={selection.certificateClass}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Token Type *</label>
              <select
                value={selection.tokenType}
                onChange={(e) => setSelection({ ...selection, tokenType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-600 outline-none"
              >
                <option value="Not Required">Not Required</option>
                <option value="Crypto Token">Crypto Token</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Certificate Types *</label>
              <select
                value={selection.certificateType}
                onChange={(e) => setSelection({ ...selection, certificateType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-600 outline-none"
              >
                <option value="Signing">Signing</option>
                <option value="Signing & Encryption">Signing &amp; Encryption</option>
                <option value="Encryption">Encryption</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Certificate Validity *</label>
              <select
                value={selection.validity}
                onChange={(e) => setSelection({ ...selection, validity: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-600 outline-none"
              >
                <option value="1 Year">1 Year</option>
                <option value="2 Years">2 Years</option>
                <option value="3 Years">3 Years</option>
              </select>
            </div>
          </div>
        </div>

        <hr className="border-slate-200" />

        {/* 2. Applicant Details (As per PAN) */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-emerald-900">2. Applicant Details (As per PAN)</h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Name as per PAN *</label>
              <input
                value={form.nameAsPerPan}
                onChange={(e) => setForm({ ...form, nameAsPerPan: e.target.value.toUpperCase() })}
                placeholder="Name as per PAN"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Gender *</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-600 outline-none"
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Date of Birth * (18+ Years)</label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">PAN No *</label>
              <input
                maxLength={10}
                value={form.panNumber}
                onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
                placeholder="ABCDE1234F"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono uppercase focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email ID *</label>
              <input
                type="email"
                value={form.emailId}
                onChange={(e) => setForm({ ...form, emailId: e.target.value })}
                placeholder="Email Address"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mobile No *</label>
              <input
                maxLength={10}
                value={form.mobileNumber}
                onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                placeholder="10-digit Mobile Number"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">eKYC ID *</label>
              <input
                value={form.ekycId}
                onChange={(e) => setForm({ ...form, ekycId: e.target.value })}
                placeholder="[PanNumber]@pan.tdsc"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">eKYC PIN (6 digits, never stored plain)</label>
              <div className="flex gap-2">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={form.ekycPin}
                  onChange={(e) => setForm({ ...form, ekycPin: e.target.value })}
                  placeholder="e.g. 123456"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="px-3 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-200 text-xs font-bold text-slate-700"
                >
                  {showPin ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">BP Code</label>
              <input
                disabled={!form.bpCodeAvailable}
                value={form.bpCode}
                onChange={(e) => setForm({ ...form, bpCode: e.target.value })}
                placeholder="REFERENCE CODE (E.G. PRO30385)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm disabled:bg-slate-100 focus:ring-2 focus:ring-emerald-600 outline-none"
              />
              <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-600">
                <span>Is BP Code Available?</span>
                <label className="inline-flex items-center gap-1 font-semibold cursor-pointer">
                  <input
                    type="radio"
                    checked={form.bpCodeAvailable}
                    onChange={() => setForm({ ...form, bpCodeAvailable: true })}
                    className="accent-[#00a63e]"
                  />
                  Yes
                </label>
                <label className="inline-flex items-center gap-1 font-semibold cursor-pointer">
                  <input
                    type="radio"
                    checked={!form.bpCodeAvailable}
                    onChange={() => setForm({ ...form, bpCodeAvailable: false, bpCode: '' })}
                    className="accent-[#00a63e]"
                  />
                  No
                </label>
              </div>
            </div>
          </div>
        </div>

        <hr className="border-slate-200" />

        {/* 3. Address Details */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-emerald-900">3. Address Details</h3>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Address *</label>
            <textarea
              rows={2}
              value={form.fullAddress}
              onChange={(e) => setForm({ ...form, fullAddress: e.target.value })}
              placeholder="House/Flat No, Street, Landmark, Locality..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Pincode *</label>
              <input
                maxLength={6}
                value={form.pinCode}
                onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                placeholder="6-digit Pincode"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">City / District *</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="City Name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">State *</label>
              <input
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                placeholder="State"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
          </div>
        </div>

        <hr className="border-slate-200" />

        {/* 4. Supporting Documents & Photo */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-emerald-900">4. Supporting Documents &amp; Photo</h3>
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-slate-700">
            <strong>Note:</strong> Supported proof formats are PDF, JPEG, JPG, PNG. Files are uploaded securely
            to Cloudflare R2 storage for verification.
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl border border-slate-300 bg-white">
              <label className="block font-bold text-slate-700 mb-1.5">ID Proof (PAN Card / Govt ID)</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setDocs((p) => ({ ...p, identityProof: e.target.files?.[0] || null }))}
                className="w-full"
              />
            </div>
            <div className="p-3.5 rounded-xl border border-slate-300 bg-white">
              <label className="block font-bold text-slate-700 mb-1.5">Address Proof (Aadhaar / DL / Utility Bill)</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setDocs((p) => ({ ...p, addressProof: e.target.files?.[0] || null }))}
                className="w-full"
              />
            </div>

            {/* Drag & Drop Photo box matching TDSC design */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Upload Photo (jpg, jpeg, png)</label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDraggingPhoto(true);
                }}
                onDragLeave={() => setDraggingPhoto(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDraggingPhoto(false);
                  handlePhotoFile(e.dataTransfer.files?.[0]);
                }}
                className={`relative min-h-[140px] rounded-2xl border-2 border-dashed border-emerald-500 flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-colors ${
                  draggingPhoto ? 'bg-emerald-100' : 'bg-emerald-50/80 hover:bg-emerald-100/70'
                }`}
              >
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  onChange={(e) => handlePhotoFile(e.target.files?.[0])}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                {photoPreview ? (
                  <img src={photoPreview} alt="Applicant Preview" className="max-h-28 rounded-xl object-contain" />
                ) : (
                  <div className="space-y-1 text-emerald-900">
                    <UploadCloud className="w-6 h-6 mx-auto text-[#00a63e]" />
                    <div className="font-bold">Drag &amp; Drop Photo</div>
                    <div className="text-slate-600">or click to browse</div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3 rounded-xl border border-slate-300 bg-white">
                <label className="block font-bold text-slate-700 mb-1">Optional Additional Document</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setDocs((p) => ({ ...p, optionalDoc: e.target.files?.[0] || null }))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Remark (Optional)</label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Any special instruction or preferred callback time..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-600 outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={validateForm}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
            >
              <FileCheck2 className="w-4 h-4" /> Validate Form
            </button>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold"
            >
              <Eye className="w-4 h-4" /> Preview Application
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitApplication('DRAFT')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold"
            >
              <Save className="w-4 h-4" /> Save Draft
            </button>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitApplication('SUBMIT')}
            className="tdsc-btn-green inline-flex items-center gap-2 px-7 py-3 rounded-full text-sm font-bold"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Submitting...' : 'Proceed & Submit DSC Application'}</span>
          </button>
        </div>
      </div>

      {/* Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-emerald-900 border-b pb-2">Application Preview</h3>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div><strong>Product:</strong> {selection.certificateClass} {selection.certificateType} ({selection.validity})</div>
              <div><strong>Token:</strong> {selection.tokenType}</div>
              <div><strong>Name as per PAN:</strong> {form.nameAsPerPan || '-'}</div>
              <div><strong>PAN Number:</strong> {form.panNumber || '-'}</div>
              <div><strong>Gender / DOB:</strong> {form.gender || '-'} / {form.dateOfBirth || '-'}</div>
              <div><strong>Mobile / Email:</strong> {form.mobileNumber} / {form.emailId}</div>
              <div className="sm:col-span-2">
                <strong>Address:</strong> {form.fullAddress}, {form.city}, {form.state} - {form.pinCode}
              </div>
              <div><strong>Total Payable (incl. GST):</strong> ₹{pricing?.totalAmount?.toLocaleString('en-IN') || 'Calculated on submit'}</div>
            </div>
            <div className="flex justify-end pt-3 border-t">
              <button
                onClick={() => setPreviewOpen(false)}
                className="tdsc-btn-green px-5 py-2 rounded-full text-xs font-bold"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
