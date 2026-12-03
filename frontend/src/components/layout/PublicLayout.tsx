import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, Phone, Mail, ShieldCheck, Clock, MapPin, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, companySettings } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const companyName = companySettings.company_name || 'Mr. Perfect Solutions';
  const platformName = companySettings.platform_name || 'MR. PERFECT CARE';
  const chennaiPhone = companySettings.chennai_office_phone || '+91 7200208420';
  const hyderabadPhone = companySettings.hyderabad_office_phone || '+91 8500053232';
  const supportEmail = companySettings.support_email || 'mrperfectsolutions@gmail.com';
  const hours = companySettings.business_hours || '9:00 AM to 7:00 PM (Mon - Sat)';

  const dashboardPath =
    user?.role === 'ADMIN' ? '/admin' : user?.role === 'TECHNICIAN' ? '/technician' : '/customer/dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top corporate contact bar */}
      <div className="bg-brand-navy-dark text-slate-200 text-xs py-2 px-4 hidden md:block">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-brand-sky" /> Chennai: {chennaiPhone}
            </span>
            <span className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-brand-sky" /> Hyderabad: {hyderabadPhone}
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-brand-sky" /> {supportEmail}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-brand-sky" /> {hours}
            </span>
            <a
              href={companySettings.official_website || 'https://mrperfectsolutions.in/'}
              target="_blank"
              rel="noreferrer"
              className="text-brand-sky hover:underline font-medium"
            >
              Official Website
            </a>
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <img
              src="/images/logo.png"
              alt={companyName}
              className="h-10 w-auto object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/brand/mr-perfect-logo.png';
              }}
            />
            <div className="hidden sm:block border-l border-slate-200 pl-3">
              <span className="block text-xs font-extrabold tracking-wider text-brand-navy">{platformName}</span>
              <span className="block text-[11px] text-slate-500">Customer Support & Service</span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-700">
            <Link to="/" className="hover:text-brand-navy transition-colors">Home</Link>
            <a href="/#services" className="hover:text-brand-navy transition-colors">Services</a>
            <a href="/#catalogue" className="hover:text-brand-navy transition-colors">Products</a>
            <a href="/#faq" className="hover:text-brand-navy transition-colors">FAQ</a>
            <a href="/#contact" className="hover:text-brand-navy transition-colors">Contact Support</a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <>
                <Button variant="outline" size="sm" onClick={() => navigate(dashboardPath)}>
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    await logout();
                    navigate('/');
                  }}
                >
                  <LogOut className="h-4 w-4" /> Logout
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                  Customer Login
                </Button>
                <Button variant="default" size="sm" onClick={() => navigate('/register')}>
                  Register
                </Button>
                <Button variant="accent" size="sm" onClick={() => navigate('/customer/complaints/new')}>
                  Submit Complaint
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2 text-sm font-medium">
              <Link to="/" onClick={() => setMobileOpen(false)} className="py-1.5">Home</Link>
              <a href="/#services" onClick={() => setMobileOpen(false)} className="py-1.5">Services</a>
              <a href="/#catalogue" onClick={() => setMobileOpen(false)} className="py-1.5">Products</a>
              <a href="/#faq" onClick={() => setMobileOpen(false)} className="py-1.5">FAQ</a>
              <a href="/#contact" onClick={() => setMobileOpen(false)} className="py-1.5">Contact Support</a>
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              {user ? (
                <>
                  <Button onClick={() => { setMobileOpen(false); navigate(dashboardPath); }}>Go to Dashboard</Button>
                  <Button variant="outline" onClick={async () => { await logout(); setMobileOpen(false); navigate('/'); }}>Logout</Button>
                </>
              ) : (
                <>
                  <Button onClick={() => { setMobileOpen(false); navigate('/login'); }}>Customer Login</Button>
                  <Button variant="outline" onClick={() => { setMobileOpen(false); navigate('/register'); }}>Customer Register</Button>
                  <Button variant="accent" onClick={() => { setMobileOpen(false); navigate('/customer/complaints/new'); }}>Submit Complaint</Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Official Corporate Footer */}
      <footer className="bg-brand-navy-dark text-slate-300 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="inline-flex items-center gap-2.5 bg-white rounded-lg px-3 py-2 mb-4">
              <img src="/images/logo.png" alt={companyName} className="h-8 w-auto object-contain" />
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {platformName} — Centralized customer support, installation scheduling, warranty tracking, and service ticket management for {companyName}.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-brand-sky">
              <ShieldCheck className="h-4 w-4" />
              <span>Security Systems & Smart Automation Support</span>
            </div>
          </div>

          <div>
            <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-3">
              {companySettings.chennai_office_label || 'Chennai Office'}
            </h4>
            <p className="text-sm flex items-start gap-2 leading-relaxed">
              <MapPin className="h-4 w-4 text-brand-sky shrink-0 mt-1" />
              <span>
                {companySettings.chennai_office_address ||
                  '2nd Floor, Mars Venue, Velachery Main Road, Medavakkam, Land Mark: Above Repco Bank, Kanchipuram, Tamilnadu - 600100'}
              </span>
            </p>
            <p className="text-sm mt-2 flex items-center gap-2 text-white font-semibold">
              <Phone className="h-4 w-4 text-brand-sky" /> {chennaiPhone}
            </p>
          </div>

          <div>
            <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-3">
              {companySettings.hyderabad_office_label || 'Hyderabad Office'}
            </h4>
            <p className="text-sm flex items-start gap-2 leading-relaxed">
              <MapPin className="h-4 w-4 text-brand-sky shrink-0 mt-1" />
              <span>
                {companySettings.hyderabad_office_address ||
                  'H.no: 6-3-2013, Plot No : 508, NGOs colony, Vanasthalipuram, Hyderabad - 500070'}
              </span>
            </p>
            <p className="text-sm mt-2 flex items-center gap-2 text-white font-semibold">
              <Phone className="h-4 w-4 text-brand-sky" /> {hyderabadPhone}
            </p>
          </div>

          <div>
            <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-3">Support & Portals</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/customer/complaints/new" className="hover:text-brand-sky">Submit a Complaint</Link></li>
              <li><Link to="/customer/complaints" className="hover:text-brand-sky">Track My Complaint</Link></li>
              <li><Link to="/login" className="hover:text-brand-sky">Customer Portal Login</Link></li>
              <li><Link to="/technician/login" className="hover:text-brand-sky">Technician Portal Login</Link></li>
              <li><Link to="/admin/login" className="hover:text-brand-sky">Admin Portal Login</Link></li>
            </ul>
            <p className="mt-4 text-xs text-slate-400">Support Email: {supportEmail}</p>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 px-4 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} {companyName} ({platformName}). All Rights Reserved.
        </div>
      </footer>
    </div>
  );
};
