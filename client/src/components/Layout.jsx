import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileText,
  ShoppingBag,
  FolderCheck,
  CreditCard,
  BarChart3,
  Settings,
  ShieldCheck,
  Bell,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Workflow,
  UserCog,
  ClipboardCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/client.js';

export default function Layout({ children }) {
  const { user, logout, publicConfig } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    api
      .get('/system/notifications')
      .then((res) => {
        setNotifications(res.data?.data?.notifications || []);
        setUnreadCount(res.data?.data?.unreadCount || 0);
      })
      .catch(() => {});
  }, [user]);

  const markAllRead = async () => {
    await api.patch('/system/notifications/read-all');
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isAdminTier = ['super_admin', 'admin', 'manager'].includes(user?.role);
  const isStaff = ['super_admin', 'admin', 'manager', 'employee'].includes(user?.role);

  const navItems = isStaff
    ? [
        ...(isAdminTier
          ? [{ to: '/admin', label: 'Admin Dashboard', icon: LayoutDashboard }]
          : []),
        { to: '/employee', label: 'Employee Workspace', icon: ClipboardCheck },
        { to: '/customers', label: 'Customer Master', icon: Users },
        { to: '/products', label: 'DSC Product Selector', icon: ShoppingBag },
        { to: '/apply/pan', label: 'New PAN DSC Form', icon: FileText },
        { to: '/apply/aadhaar', label: 'Aadhaar DSC (3 Modes)', icon: ShieldCheck },
        { to: '/applications', label: 'Application Tracking', icon: FolderCheck },
        { to: '/documents', label: 'Document Vault', icon: FolderCheck },
        { to: '/payments', label: 'Payment Management', icon: CreditCard },
        ...(isAdminTier
          ? [
              { to: '/reports', label: 'Reports & Exports', icon: BarChart3 },
              { to: '/provider', label: 'ProDigiSign Workflow', icon: Workflow },
            ]
          : []),
        ...(['super_admin', 'admin'].includes(user?.role)
          ? [
              { to: '/users', label: 'Staff & Role Access', icon: UserCog },
              { to: '/settings', label: 'Settings & Pricing', icon: Settings },
            ]
          : []),
      ]
    : [
        { to: '/customer', label: 'Customer Dashboard', icon: LayoutDashboard },
        { to: '/customer/apply', label: 'Apply for DSC (Wizard)', icon: ShoppingBag },
        { to: '/applications', label: 'My Applications', icon: FileText },
        { to: '/documents', label: 'My Documents', icon: FolderCheck },
        { to: '/payments', label: 'Payments & Receipts', icon: CreditCard },
        { to: '/customer/profile', label: 'My Profile & Support', icon: Users },
      ];

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-72 bg-gradient-to-b from-blue-950 via-blue-900 to-blue-950 text-white flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-blue-800/70 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="tdsc-logo-box w-11 h-11 rounded-xl p-1 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src="/tdsc-logo.png"
                alt="TDSC Logo"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wide leading-tight">TRIVENI DSC</div>
              <div className="text-[11px] text-emerald-300 leading-tight">eTender Service Pvt. Ltd.</div>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-blue-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/admin' || item.to === '/employee' || item.to === '/customer'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-white text-blue-900 shadow-sm font-semibold'
                      : 'text-blue-100 hover:bg-blue-800/60 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-blue-800/70 text-xs text-blue-200 space-y-2">
          <a
            href={publicConfig.mainWebsiteUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-blue-800/50 hover:bg-blue-800 text-blue-100"
          >
            <span>Main Website</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <div className="px-2 pt-1 text-[11px] text-blue-300">
            Role: <span className="uppercase font-semibold text-white">{user?.role?.replace('_', ' ')}</span>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {publicConfig.companyName}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                {publicConfig.projectName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 border border-slate-200"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">Notifications</span>
                    <button onClick={markAllRead} className="text-xs text-blue-700 hover:underline">
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500 text-center">No notifications yet.</div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n._id} className={`p-3 text-xs ${n.isRead ? 'bg-white' : 'bg-blue-50/50'}`}>
                          <div className="font-semibold text-slate-800">{n.title}</div>
                          <div className="text-slate-600 mt-0.5">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden md:flex flex-col text-right">
              <span className="text-sm font-semibold text-slate-900">{user?.name}</span>
              <span className="text-xs text-slate-500">{user?.email}</span>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
