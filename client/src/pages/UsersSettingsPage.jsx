import React, { useEffect, useState } from 'react';
import { UserCog, IndianRupee, Settings, Plus, Save } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function UsersSettingsPage({ defaultTab = 'users' }) {
  const { user } = useAuth();
  const toast = useToast();
  const isSuperAdmin = user?.role === 'super_admin';

  const [tab, setTab] = useState(defaultTab);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [settings, setSettings] = useState(null);

  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    role: 'employee',
    designation: 'DSC Executive',
    department: 'DSC Operations',
  });

  const loadAll = async () => {
    try {
      const [uRes, pRes, sRes] = await Promise.all([
        api.get('/users?limit=50'),
        api.get('/products?includeInactive=true'),
        api.get('/system/settings'),
      ]);
      setUsers(uRes.data?.data?.users || []);
      setProducts(pRes.data?.data?.products || []);
      setSettings(sRes.data?.data?.settings || null);
    } catch {
      toast.error('Failed to load settings or users.');
    }
  };

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    loadAll();
  }, []);

  const createStaff = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users', newStaff);
      toast.success('Staff account created.');
      setNewStaff({
        name: '',
        email: '',
        mobile: '',
        password: '',
        role: 'employee',
        designation: 'DSC Executive',
        department: 'DSC Operations',
      });
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create staff.');
    }
  };

  const toggleUserActive = async (u) => {
    try {
      await api.patch(`/users/${u._id}`, { isActive: !u.isActive });
      toast.success(`User ${u.isActive ? 'deactivated' : 'activated'}.`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user.');
    }
  };

  const updateProductPrice = async (prod, field, value) => {
    try {
      await api.patch(`/products/${prod._id}`, { [field]: Number(value) });
      toast.success(`Updated ${prod.name}`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update product price.');
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/system/settings', settings);
      toast.success('System settings saved.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Only Super Admin can update global settings.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Administration, Pricing & Settings</h2>
        <p className="text-sm text-slate-500">
          Manage staff roles, configure DSC product prices & GST rates, duplicate rules & domain URLs
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'users', label: 'Staff & Role Access', icon: UserCog },
          { id: 'pricing', label: 'Product Pricing & GST', icon: IndianRupee },
          { id: 'settings', label: 'System & Domain Settings', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border ${
                tab === t.id
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'users' && (
        <div className="space-y-6">
          <form onSubmit={createStaff} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-700" /> Add Admin / Manager / DSC Employee
            </h3>
            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <input required placeholder="Full Name *" value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input required type="email" placeholder="Email *" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input required placeholder="10-Digit Mobile *" pattern="[6-9][0-9]{9}" value={newStaff.mobile} onChange={(e) => setNewStaff({ ...newStaff, mobile: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <input required type="password" minLength={8} placeholder="Password (min 8 chars) *" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
              <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                <option value="employee">DSC Employee</option>
                <option value="manager">Manager</option>
                {isSuperAdmin && <option value="admin">Admin</option>}
              </select>
              <input placeholder="Designation" value={newStaff.designation} onChange={(e) => setNewStaff({ ...newStaff, designation: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
              Create Staff User
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email / Mobile</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{u.name}</td>
                    <td className="px-4 py-3">{u.email}<div className="text-slate-500">{u.mobile}</div></td>
                    <td className="px-4 py-3 uppercase font-bold text-blue-800">{u.role}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full font-semibold ${u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => toggleUserActive(u)}
                        className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'pricing' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">SKU & Product</th>
                <th className="px-4 py-3">Config</th>
                <th className="px-4 py-3">Cert Price (INR)</th>
                <th className="px-4 py-3">Token Price (INR)</th>
                <th className="px-4 py-3">Assisted (INR)</th>
                <th className="px-4 py-3">GST %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{p.name}</div>
                    <div className="font-mono text-[11px] text-slate-500">{p.sku}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {p.userType} • {p.validity} • {p.ekycType}
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      defaultValue={p.certificatePrice}
                      onBlur={(e) => Number(e.target.value) !== p.certificatePrice && updateProductPrice(p, 'certificatePrice', e.target.value)}
                      className="w-24 px-2 py-1 rounded-lg border border-slate-300"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      defaultValue={p.tokenPrice}
                      onBlur={(e) => Number(e.target.value) !== p.tokenPrice && updateProductPrice(p, 'tokenPrice', e.target.value)}
                      className="w-20 px-2 py-1 rounded-lg border border-slate-300"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      defaultValue={p.assistedServicePrice}
                      onBlur={(e) => Number(e.target.value) !== p.assistedServicePrice && updateProductPrice(p, 'assistedServicePrice', e.target.value)}
                      className="w-20 px-2 py-1 rounded-lg border border-slate-300"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      defaultValue={p.gstRate}
                      onBlur={(e) => Number(e.target.value) !== p.gstRate && updateProductPrice(p, 'gstRate', e.target.value)}
                      className="w-16 px-2 py-1 rounded-lg border border-slate-300"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'settings' && settings && (
        <form onSubmit={saveSettings} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 max-w-4xl">
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold mb-1">Company Name</label>
              <input value={settings.companyName} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Support Email</label>
              <input value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Main Website Domain</label>
              <input value={settings.mainWebsiteUrl} onChange={(e) => setSettings({ ...settings, mainWebsiteUrl: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Application Portal Domain</label>
              <input value={settings.portalUrl} onChange={(e) => setSettings({ ...settings, portalUrl: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Max Document File Size (MB)</label>
              <input
                type="number"
                value={settings.uploadLimits?.maxFileSizeMb || 5}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    uploadLimits: { ...settings.uploadLimits, maxFileSizeMb: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Default GST Rate (%)</label>
              <input
                type="number"
                value={settings.pricingDefaults?.defaultGstRate ?? 18}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    pricingDefaults: { ...settings.pricingDefaults, defaultGstRate: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
          </div>

          <div className="border-t pt-4">
            <div className="text-xs font-bold uppercase text-slate-600 mb-2">Configurable Customer Duplicate Checks</div>
            <div className="flex flex-wrap gap-6 text-xs">
              {[
                ['checkPan', 'Prevent Duplicate PAN Number'],
                ['checkMobile', 'Prevent Duplicate Mobile Number'],
                ['checkEmail', 'Prevent Duplicate Email ID'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.duplicateChecks?.[key])}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        duplicateChecks: { ...settings.duplicateChecks, [key]: e.target.checked },
                      })
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {isSuperAdmin && (
            <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold">
              <Save className="w-4 h-4" /> Save System Settings
            </button>
          )}
        </form>
      )}
    </div>
  );
}
