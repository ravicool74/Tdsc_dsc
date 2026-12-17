import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, UserPlus, Eye, Edit3, X, Upload, Loader2 } from 'lucide-react';
import api from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const INITIAL_FORM = {
  customerName: '',
  fatherOrHusbandName: '',
  mobileNumber: '',
  alternateMobileNumber: '',
  emailId: '',
  panNumber: '',
  address: '',
  city: '',
  district: '',
  state: '',
  pinCode: '',
  customerType: 'Individual',
};

export default function CustomersPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [customerType, setCustomerType] = useState('');
  const [modalOpen, setModalOpen] = useState(searchParams.get('action') === 'new');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [docFile, setDocFile] = useState(null);
  const [docCategory, setDocCategory] = useState('PAN Card');

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/customers', { params: { search, customerType, limit: 50 } });
      setCustomers(res.data?.data?.customers || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [customerType]);

  const openCreate = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (cust) => {
    setEditingId(cust._id);
    setForm({
      customerName: cust.customerName || '',
      fatherOrHusbandName: cust.fatherOrHusbandName || '',
      mobileNumber: cust.mobileNumber || '',
      alternateMobileNumber: cust.alternateMobileNumber || '',
      emailId: cust.emailId || '',
      panNumber: cust.panNumber || '',
      address: cust.address || '',
      city: cust.city || '',
      district: cust.district || '',
      state: cust.state || '',
      pinCode: cust.pinCode || '',
      customerType: cust.customerType || 'Individual',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.patch(`/customers/${editingId}`, form);
        toast.success('Customer updated successfully.');
      } else {
        await api.post('/customers', form);
        toast.success('Customer created successfully.');
      }
      setModalOpen(false);
      fetchCustomers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save customer.');
    } finally {
      setSaving(false);
    }
  };

  const viewProfile = async (id) => {
    setProfileLoading(true);
    try {
      const res = await api.get(`/customers/${id}`);
      setSelectedProfile(res.data?.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load customer profile.');
    } finally {
      setProfileLoading(false);
    }
  };

  const uploadCustomerDoc = async (e) => {
    e.preventDefault();
    if (!docFile || !selectedProfile?.customer?._id) return;
    const fd = new FormData();
    fd.append('file', docFile);
    fd.append('customerId', selectedProfile.customer._id);
    fd.append('category', docCategory);
    try {
      await api.post('/documents/upload', fd);
      toast.success('Customer document uploaded.');
      setDocFile(null);
      viewProfile(selectedProfile.customer._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Document upload failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Customer Master</h2>
          <p className="text-sm text-slate-500">
            Manage applicants, organizations, duplicate checks, documents & history
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm"
        >
          <UserPlus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchCustomers()}
            placeholder="Search by Customer ID, Name, Mobile, PAN or Email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 outline-none"
          />
        </div>
        <select
          value={customerType}
          onChange={(e) => setCustomerType(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Customer Types</option>
          <option value="Individual">Individual</option>
          <option value="Foreign Individual">Foreign Individual</option>
          <option value="Organization">Organization</option>
          <option value="Foreign Organization">Foreign Organization</option>
        </select>
        <button
          onClick={fetchCustomers}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
        >
          Search
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Customer ID</th>
                <th className="px-4 py-3">Name & Guardian</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">PAN & Type</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No customers found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c._id} className="hover:bg-blue-50/30">
                    <td className="px-4 py-3 font-semibold text-blue-700">{c.customerId}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{c.customerName}</div>
                      <div className="text-xs text-slate-500">{c.fatherOrHusbandName || '-'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{c.mobileNumber}</div>
                      <div className="text-xs text-slate-500">{c.emailId}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-semibold">{c.panNumber || 'N/A'}</div>
                      <div className="text-xs text-slate-500">{c.customerType}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {[c.city, c.state, c.pinCode].filter(Boolean).join(', ') || '-'}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => viewProfile(c._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> Profile
                      </button>
                      <button
                        onClick={() => openEdit(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 border border-slate-200 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                {editingId ? 'Edit Customer Record' : 'Add New Customer'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Name *</label>
                <input
                  required
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Father / Husband Name</label>
                <input
                  value={form.fatherOrHusbandName}
                  onChange={(e) => setForm({ ...form, fatherOrHusbandName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  required
                  pattern="[6-9][0-9]{9}"
                  value={form.mobileNumber}
                  onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Alternate Mobile</label>
                <input
                  value={form.alternateMobileNumber}
                  onChange={(e) => setForm({ ...form, alternateMobileNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email ID *</label>
                <input
                  type="email"
                  required
                  value={form.emailId}
                  onChange={(e) => setForm({ ...form, emailId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PAN Number</label>
                <input
                  maxLength={10}
                  value={form.panNumber}
                  onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
                  placeholder="ABCDE1234F"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Type</label>
                <select
                  value={form.customerType}
                  onChange={(e) => setForm({ ...form, customerType: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Individual">Individual</option>
                  <option value="Foreign Individual">Foreign Individual</option>
                  <option value="Organization">Organization</option>
                  <option value="Foreign Organization">Foreign Organization</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code</label>
                <input
                  maxLength={6}
                  value={form.pinCode}
                  onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">District</label>
                <input
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                <input
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
                >
                  {saving ? 'Saving...' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Profile Modal */}
      {(selectedProfile || profileLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full p-6 border border-slate-200 my-8 max-h-[90vh] overflow-y-auto">
            {profileLoading ? (
              <div className="py-12 text-center text-blue-700">Loading profile...</div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-xs font-bold text-blue-700">{selectedProfile.customer.customerId}</div>
                    <h3 className="text-xl font-bold text-slate-900">{selectedProfile.customer.customerName}</h3>
                    <p className="text-xs text-slate-500">
                      Registered {new Date(selectedProfile.customer.registrationDate).toLocaleDateString('en-IN')} •{' '}
                      {selectedProfile.customer.customerType}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedProfile(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid sm:grid-cols-3 gap-4 text-xs bg-slate-50 p-4 rounded-xl">
                  <div>
                    <span className="text-slate-500 block">Mobile / Alt</span>
                    <span className="font-semibold">
                      {selectedProfile.customer.mobileNumber} {selectedProfile.customer.alternateMobileNumber ? `/ ${selectedProfile.customer.alternateMobileNumber}` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Email</span>
                    <span className="font-semibold">{selectedProfile.customer.emailId}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">PAN</span>
                    <span className="font-semibold font-mono">{selectedProfile.customer.panNumber || 'N/A'}</span>
                  </div>
                  <div className="sm:col-span-3">
                    <span className="text-slate-500 block">Address</span>
                    <span className="font-medium">
                      {[selectedProfile.customer.address, selectedProfile.customer.city, selectedProfile.customer.district, selectedProfile.customer.state, selectedProfile.customer.pinCode]
                        .filter(Boolean)
                        .join(', ') || 'Not specified'}
                    </span>
                  </div>
                </div>

                {/* Upload Document for Customer */}
                <form onSubmit={uploadCustomerDoc} className="flex flex-wrap items-center gap-3 p-3.5 rounded-xl border border-blue-100 bg-blue-50/40">
                  <select
                    value={docCategory}
                    onChange={(e) => setDocCategory(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="PAN Card">PAN Card</option>
                    <option value="Aadhaar Proof">Aadhaar Proof</option>
                    <option value="Address Proof">Address Proof</option>
                    <option value="Identity Proof">Identity Proof</option>
                    <option value="Photograph">Photograph</option>
                    <option value="Other Documents">Other Documents</option>
                  </select>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                    className="text-xs flex-1"
                  />
                  <button
                    type="submit"
                    disabled={!docFile}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload Document
                  </button>
                </form>

                {/* Application History */}
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mb-2">
                    Application History ({selectedProfile.applications.length})
                  </h4>
                  <div className="space-y-2">
                    {selectedProfile.applications.map((a) => (
                      <div key={a._id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 text-xs">
                        <div>
                          <Link to={`/applications/${a._id}`} className="font-bold text-blue-700 hover:underline">
                            {a.applicationId}
                          </Link>
                          <div className="text-slate-500">
                            {a.selection?.certificateType} ({a.selection?.validity}) • {a.applicationMode}
                          </div>
                        </div>
                        <StatusBadge status={a.status} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Payment History */}
                <div>
                  <h4 className="text-sm font-bold text-slate-900 mb-2">
                    Payment History ({selectedProfile.payments.length})
                  </h4>
                  <div className="space-y-2">
                    {selectedProfile.payments.map((p) => (
                      <div key={p._id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 text-xs">
                        <div>
                          <span className="font-bold text-slate-900">{p.receiptNumber}</span>
                          <span className="text-slate-500 ml-2">
                            {p.paymentMode} • Paid ₹{p.amountPaid} / ₹{p.totalAmount}
                          </span>
                        </div>
                        <StatusBadge status={p.paymentStatus} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
