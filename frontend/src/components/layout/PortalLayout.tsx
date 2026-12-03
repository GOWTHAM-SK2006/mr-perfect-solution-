import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarClock,
  ClipboardList,
  FileBarChart2,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  SearchCheck,
  Settings,
  ShieldCheck,
  UserCheck,
  UserCircle,
  Users,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useWebSocket } from '@/context/WebSocketContext';
import { cn, formatDateTime } from '@/lib/utils';
import { CustomerBottomNav } from './CustomerBottomNav';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

function getInitials(name?: string | null): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const PortalLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, companySettings } = useAuth();
  const { connected, unreadCount, notifications, markRead, markAllRead, toastMessage, dismissToast } = useWebSocket();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const isCustomer = user?.role === 'CUSTOMER';
  const platformName = companySettings.platform_name || 'MR. PERFECT CARE';

  const navItems: NavItem[] = (() => {
    if (user?.role === 'ADMIN') {
      return [
        { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
        { label: 'Complaints', to: '/admin/complaints', icon: ClipboardList },
        { label: 'Products & Services', to: '/admin/products', icon: Package },
        { label: 'Technicians', to: '/admin/technicians', icon: Wrench },
        { label: 'Customers', to: '/admin/customers', icon: Users },
        { label: 'Warranties', to: '/admin/warranties', icon: ShieldCheck },
        { label: 'Appointments', to: '/admin/appointments', icon: CalendarClock },
        { label: 'Reports & Export', to: '/admin/reports', icon: FileBarChart2 },
        { label: 'Settings & Audit', to: '/admin/settings', icon: Settings },
      ];
    }
    if (user?.role === 'TECHNICIAN') {
      return [
        { label: 'Assigned Jobs', to: '/technician', icon: Wrench, end: true },
        { label: 'Change Password', to: '/change-password', icon: UserCheck },
      ];
    }
    return [
      { label: 'Dashboard', to: '/customer/dashboard', icon: LayoutDashboard },
      { label: 'Submit Complaint', to: '/customer/complaints/new', icon: PlusCircle },
      { label: 'My Complaints', to: '/customer/complaints', icon: ClipboardList, end: true },
      { label: 'Track Complaint', to: '/customer/track', icon: SearchCheck },
      { label: 'Profile & Warranties', to: '/customer/profile', icon: UserCircle },
      { label: 'Support Home', to: '/', icon: Home },
    ];
  })();

  const handleLogout = async () => {
    const role = user?.role;
    await logout();
    navigate(role === 'ADMIN' ? '/admin/login' : role === 'TECHNICIAN' ? '/technician/login' : '/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-50 overflow-x-hidden">
      {/* Desktop Sidebar (lg and above) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-brand-navy-dark text-white shrink-0">
        <div className="h-16 px-4 flex items-center gap-3 border-b border-white/10 bg-white">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <img
              src="/images/logo.png"
              alt="Mr. Perfect Solutions"
              className="h-9 w-auto object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/brand/mr-perfect-logo.png';
              }}
            />
          </Link>
        </div>

        <div className="px-4 py-3 border-b border-white/10">
          <p className="text-[11px] uppercase tracking-wider text-brand-sky font-semibold">{platformName}</p>
          <p className="text-xs text-slate-300 mt-0.5 truncate">{user?.role} PORTAL</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand-sky/20 text-white border-l-4 border-brand-sky'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="mb-3">
            <p className="text-sm font-semibold truncate">{user?.fullName}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/20"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer for Admin & Technician only (Customer uses Bottom Nav) */}
      {!isCustomer && sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64 bg-brand-navy-dark text-white flex flex-col">
            <div className="h-16 px-4 flex items-center justify-between bg-white border-b">
              <img src="/images/logo.png" alt="Mr. Perfect Solutions" className="h-8 w-auto" />
              <button type="button" onClick={() => setSidebarOpen(false)} className="text-slate-700 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                        isActive ? 'bg-brand-sky/20 text-white' : 'text-slate-300 hover:bg-white/10'
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header (Compact Mobile Banking Style for Customer Mobile, Full Header for Desktop) */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 pt-safe">
          <div className="h-14 lg:h-16 px-3.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
            {/* Left Side */}
            <div className="flex items-center gap-2.5 min-w-0">
              {!isCustomer && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="lg:hidden rounded-lg p-2 text-slate-700 hover:bg-slate-100"
                  aria-label="Open Navigation Menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
              )}

              {/* Compact Mobile Logo + App Title (shown on mobile < lg) */}
              <Link
                to={isCustomer ? '/customer/dashboard' : '/'}
                className="flex items-center gap-2 min-w-0 lg:hidden"
              >
                <img
                  src="/images/logo-footer.png"
                  alt="Mr. Perfect Solutions"
                  className="h-7 w-7 sm:h-8 sm:w-8 object-contain shrink-0"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/images/logo.png';
                  }}
                />
                <div className="min-w-0 leading-tight">
                  <span className="block text-xs sm:text-sm font-extrabold tracking-tight text-brand-navy truncate">
                    {platformName}
                  </span>
                  <span className="block text-[10px] font-medium text-slate-500 truncate">
                    {companySettings.company_name || 'Mr. Perfect Solutions'}
                  </span>
                </div>
              </Link>

              {/* Desktop Portal Title */}
              <span className="text-sm font-bold text-brand-navy hidden lg:inline truncate">
                {companySettings.company_name || 'Mr. Perfect Solutions'} — {user?.role} Portal
              </span>
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <span
                className={cn(
                  'hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border',
                  connected
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                )}
                title={connected ? 'Real-time WebSocket updates connected' : 'Periodic sync active'}
              >
                {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                <span>{connected ? 'Live' : 'Sync'}</span>
              </span>

              {/* Notification Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-accent px-1 text-[10px] font-bold text-white ring-2 ring-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                    <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-2xl z-50 overflow-hidden">
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-slate-50/60">
                        <span className="text-sm font-bold text-slate-900">
                          Notifications {unreadCount > 0 && `(${unreadCount})`}
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => void markAllRead()}
                            className="text-xs font-semibold text-brand-navy hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {notifications.length === 0 ? (
                          <p className="p-6 text-sm text-slate-500 text-center">No notifications yet.</p>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              onClick={() => {
                                if (!n.read) void markRead(n.id);
                                if (n.relatedComplaintId) {
                                  setNotifOpen(false);
                                  if (user?.role === 'ADMIN') navigate(`/admin/complaints/${n.relatedComplaintId}`);
                                  else if (user?.role === 'CUSTOMER') navigate(`/customer/complaints/${n.relatedComplaintId}`);
                                  else if (user?.role === 'TECHNICIAN') navigate(`/technician/assignments/${n.relatedComplaintId}`);
                                }
                              }}
                              className={cn(
                                'p-3.5 cursor-pointer hover:bg-slate-50 transition-colors',
                                !n.read && 'bg-sky-50/70'
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                                {!n.read && <span className="h-2 w-2 rounded-full bg-brand-accent mt-1.5 shrink-0" />}
                              </div>
                              <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                              <p className="text-[11px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Profile Avatar (Customer mobile & header quick link) */}
              {isCustomer && (
                <Link
                  to="/customer/profile"
                  aria-label="Customer Profile"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-navy text-white text-xs font-extrabold shadow-sm ring-2 ring-brand-sky/30 hover:bg-brand-navy-dark transition-colors"
                  title={user?.fullName || 'Profile'}
                >
                  {getInitials(user?.fullName)}
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport Container (extra bottom padding on customer mobile for fixed bottom nav) */}
        <main
          className={cn(
            'flex-1 px-3.5 py-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto',
            isCustomer ? 'pb-28 lg:pb-8' : 'pb-8'
          )}
        >
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation for Customer Portal */}
      {isCustomer && <CustomerBottomNav />}

      {/* Live Toast (positioned safely above bottom nav on mobile) */}
      {toastMessage && (
        <div
          className={cn(
            'fixed right-3 left-3 sm:left-auto sm:right-5 z-50 sm:max-w-sm rounded-2xl border border-brand-navy/20 bg-white p-4 shadow-xl',
            isCustomer ? 'bottom-20 lg:bottom-5' : 'bottom-5'
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-brand-navy">{toastMessage.title}</p>
              <p className="text-xs text-slate-600 mt-1">{toastMessage.body}</p>
            </div>
            <button type="button" onClick={dismissToast} className="text-slate-400 hover:text-slate-600 p-1">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
