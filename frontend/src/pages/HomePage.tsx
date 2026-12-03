import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FileSearch,
  Mail,
  MapPin,
  Phone,
  Shield,
  Wrench,
} from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { BUSINESS_SERVICES } from '@/lib/utils';
import type { ApiResponse, Product } from '@/types/api';

const FAQS = [
  {
    q: 'How do I submit a product complaint or service request?',
    a: 'Register or sign in to your MR. PERFECT CARE customer account, click "Submit a Complaint", select your product from our catalogue, describe the issue, attach your invoice or photos, and receive a unique MPS Ticket ID immediately.',
  },
  {
    q: 'How can I track my complaint status and technician visit?',
    a: 'Sign in and open "My Complaints" or "Track My Complaint". Every ticket shows live status updates, assigned technician details, scheduled appointment slot, admin replies, and a complete timestamped timeline.',
  },
  {
    q: 'What documents or files should I upload with my complaint?',
    a: 'Uploading a copy of your purchase invoice (PDF/JPG/PNG) and clear product photos or short video evidence helps our engineers diagnose issues faster and verify warranty eligibility.',
  },
  {
    q: 'Should I share my CCTV/NVR/DVR administrator password in the complaint?',
    a: 'No. For your security, never enter camera, DVR, NVR, or administrator login credentials in complaint descriptions or support messages. Our technicians verify credentials safely on-site or with your authorization.',
  },
  {
    q: 'Can I request a new installation or scheduled maintenance?',
    a: 'Yes! Use the "Request Installation" or "Request Maintenance" buttons above to raise a dedicated service ticket with your preferred date and site address.',
  },
];

export const HomePage: React.FC = () => {
  const { companySettings } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get<ApiResponse<Product[]>>('/api/products')
      .then((res) => setProducts(res.data.data || []))
      .catch(() => setProducts([]));
  }, []);

  const chennaiPhone = companySettings.chennai_office_phone || '+91 7200208420';
  const hyderabadPhone = companySettings.hyderabad_office_phone || '+91 8500053232';
  const supportEmail = companySettings.support_email || 'mrperfectsolutions@gmail.com';

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-navy-dark via-brand-navy to-[#0A608A] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-semibold text-brand-sky">
              <Shield className="h-4 w-4" />
              <span>{companySettings.company_name || 'Mr. Perfect Solutions'} — Official Support Portal</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Welcome to <span className="text-brand-sky">MR. PERFECT CARE</span> Customer Support
            </h1>

            <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              Centralized after-sales service, complaint registration, warranty tracking, and field technician scheduling for CCTV, IP surveillance, access control, solar, and home automation systems.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 max-w-xl">
              <Button
                size="lg"
                variant="accent"
                className="justify-between text-base"
                onClick={() => navigate('/customer/complaints/new')}
              >
                <span className="flex items-center gap-2"><AlertCircle className="h-5 w-5" /> Submit a Complaint</span>
                <ArrowRight className="h-4 w-4" />
              </Button>

              <Button
                size="lg"
                variant="outline"
                className="justify-between bg-white text-brand-navy border-white hover:bg-slate-100 text-base"
                onClick={() => navigate('/customer/complaints')}
              >
                <span className="flex items-center gap-2"><FileSearch className="h-5 w-5" /> Track My Complaint</span>
                <ArrowRight className="h-4 w-4" />
              </Button>

              <Button
                size="lg"
                variant="secondary"
                className="justify-between bg-white/15 text-white border border-white/25 hover:bg-white/25 text-base"
                onClick={() => navigate('/customer/complaints/new?type=installation')}
              >
                <span className="flex items-center gap-2"><ClipboardCheck className="h-5 w-5" /> Request Installation</span>
                <ArrowRight className="h-4 w-4" />
              </Button>

              <Button
                size="lg"
                variant="secondary"
                className="justify-between bg-white/15 text-white border border-white/25 hover:bg-white/25 text-base"
                onClick={() => navigate('/customer/complaints/new?type=maintenance')}
              >
                <span className="flex items-center gap-2"><Wrench className="h-5 w-5" /> Request Maintenance</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="bg-white/95 text-slate-900 border-0 shadow-2xl">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                  <img src="/images/logo.png" alt="Mr. Perfect Solutions" className="h-10 w-auto object-contain" />
                </div>
                <h2 className="text-lg font-bold text-brand-navy">How Customer Care Works</h2>
                <ul className="space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Register once and submit complaints with your invoice and product photos.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Receive an instant unique Ticket ID (<code className="font-mono font-semibold text-brand-navy">MPS-YYYY-00001</code>).</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Track technician assignment, appointment time, and live status updates.</span>
                  </li>
                </ul>
                <div className="pt-2 flex flex-wrap gap-2">
                  <Link to="/register" className="text-sm font-semibold text-brand-navy hover:underline">
                    Create Customer Account →
                  </Link>
                  <span className="text-slate-300">|</span>
                  <Link to="/login" className="text-sm font-semibold text-brand-accent hover:underline">
                    Customer Sign In →
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Services & Business Categories */}
      <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">What We Support</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Security, Automation & Infrastructure Solutions
          </h2>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">
            End-to-end installation, warranty support, and maintenance across every Mr. Perfect Solutions product line.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {BUSINESS_SERVICES.map((svc) => (
            <Card key={svc.name} className="hover:border-brand-navy/40 hover:shadow-md transition-all">
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="h-9 w-9 rounded-lg bg-brand-navy/10 text-brand-navy flex items-center justify-center font-bold text-sm">
                    <Shield className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-slate-900">{svc.name}</h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{svc.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Dynamic Product & Service Catalogue */}
      <section id="catalogue" className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-brand-navy">Supported Catalogue</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                Active Products & Service Items
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Dynamically managed inventory supported under MR. PERFECT CARE.
              </p>
            </div>
            <Button onClick={() => navigate('/customer/complaints/new')}>Raise Ticket for a Product</Button>
          </div>

          {products.length === 0 ? (
            <p className="text-sm text-slate-500">Loading active catalogue...</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {products.map((p) => (
                <Card key={p.id} className="flex flex-col justify-between">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {p.itemType}
                      </span>
                      <span className="text-[11px] text-brand-navy font-medium truncate">{p.categoryName}</span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug">{p.name}</h3>
                    {p.modelNumber && <p className="text-xs text-slate-500">Model: {p.modelNumber}</p>}
                    {p.description && <p className="text-xs text-slate-600 line-clamp-2">{p.description}</p>}
                    {p.defaultWarrantyMonths != null && (
                      <p className="text-xs font-medium text-emerald-700">
                        Configured Warranty: {p.defaultWarrantyMonths} months
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center mb-8">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">Help Center</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left gap-4"
                >
                  <span className="font-semibold text-slate-900 text-sm sm:text-base">{item.q}</span>
                  <ChevronDown className={`h-5 w-5 text-slate-500 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-slate-600 border-t border-slate-100 pt-3">
                    {item.a}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Contact Support Section */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <Card className="bg-gradient-to-r from-brand-navy to-brand-navy-dark text-white border-0 overflow-hidden">
          <CardContent className="p-8 grid md:grid-cols-3 gap-6 items-start">
            <div>
              <h2 className="text-2xl font-extrabold">Contact Support</h2>
              <p className="text-sm text-slate-200 mt-2">
                Reach out to our Chennai or Hyderabad regional support teams during working hours.
              </p>
              <div className="mt-4 space-y-2 text-sm">
                <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand-sky" /> {supportEmail}</p>
                <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-brand-sky" /> {companySettings.business_hours || '9:00 AM to 7:00 PM (Mon - Sat)'}</p>
              </div>
            </div>

            <div className="rounded-xl bg-white/10 p-5 space-y-2">
              <h3 className="font-bold text-brand-sky">{companySettings.chennai_office_label || 'Chennai Office'}</h3>
              <p className="text-sm text-slate-100 flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 mt-1 text-brand-sky" />
                <span>{companySettings.chennai_office_address || '2nd Floor, Mars Venue, Velachery Main Road, Medavakkam, Kanchipuram, Tamilnadu - 600100'}</span>
              </p>
              <p className="text-base font-bold flex items-center gap-2 pt-1">
                <Phone className="h-4 w-4 text-brand-sky" /> {chennaiPhone}
              </p>
            </div>

            <div className="rounded-xl bg-white/10 p-5 space-y-2">
              <h3 className="font-bold text-brand-sky">{companySettings.hyderabad_office_label || 'Hyderabad Office'}</h3>
              <p className="text-sm text-slate-100 flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 mt-1 text-brand-sky" />
                <span>{companySettings.hyderabad_office_address || 'H.no: 6-3-2013, Plot No : 508, NGOs colony, Vanasthalipuram, Hyderabad - 500070'}</span>
              </p>
              <p className="text-base font-bold flex items-center gap-2 pt-1">
                <Phone className="h-4 w-4 text-brand-sky" /> {hyderabadPhone}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>
    </PublicLayout>
  );
};
