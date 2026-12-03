import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  PlusCircle,
  SearchCheck,
  Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState, LoadingBlock } from '@/components/ui/Feedback';
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge';
import { useWebSocket } from '@/context/WebSocketContext';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { ApiResponse, CustomerDashboardDto } from '@/types/api';

export const CustomerDashboardPage: React.FC = () => {
  const [data, setData] = useState<CustomerDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const { lastEventTimestamp } = useWebSocket();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get<ApiResponse<CustomerDashboardDto>>('/api/customer/dashboard')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, [lastEventTimestamp]);

  if (loading) return <LoadingBlock label="Loading your support dashboard..." />;
  if (!data) return null;

  const quickActions = [
    {
      label: 'Submit Complaint',
      sub: 'Report product issue',
      icon: PlusCircle,
      to: '/customer/complaints/new',
      accent: 'bg-brand-navy text-white',
    },
    {
      label: 'Track Complaint',
      sub: 'Live status timeline',
      icon: SearchCheck,
      to: '/customer/track',
      accent: 'bg-sky-100 text-brand-navy',
    },
    {
      label: 'Request Installation',
      sub: 'New site setup',
      icon: ClipboardCheck,
      to: '/customer/complaints/new?type=installation',
      accent: 'bg-orange-100 text-brand-accent',
    },
    {
      label: 'Request Maintenance',
      sub: 'Routine inspection',
      icon: Wrench,
      to: '/customer/complaints/new?type=maintenance',
      accent: 'bg-emerald-100 text-emerald-700',
    },
  ];

  const stats = [
    { label: 'Total Complaints', value: data.totalComplaints, icon: ClipboardList, color: 'text-brand-navy bg-sky-50' },
    { label: 'New Complaints', value: data.pendingComplaints, icon: Clock, color: 'text-amber-700 bg-amber-50' },
    { label: 'In Progress', value: data.inProgressComplaints, icon: Wrench, color: 'text-indigo-700 bg-indigo-50' },
    { label: 'Resolved', value: data.resolvedComplaints, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Banking-Style Greeting Hero */}
      <div className="rounded-2xl bg-gradient-to-br from-brand-navy-dark via-brand-navy to-[#0B6794] text-white p-5 sm:p-6 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-widest text-brand-sky font-bold">MR. PERFECT CARE</p>
            <h1 className="text-xl sm:text-2xl font-extrabold mt-1 truncate">Hello, {data.customerName}</h1>
            <p className="text-sm text-slate-200 mt-0.5">How can we help you today?</p>
          </div>
          <div className="hidden sm:flex flex-wrap gap-2.5 shrink-0">
            <Button variant="accent" onClick={() => navigate('/customer/complaints/new')}>
              <PlusCircle className="h-4 w-4" /> Submit Complaint
            </Button>
            <Button
              variant="outline"
              className="bg-white text-brand-navy border-white hover:bg-slate-100"
              onClick={() => navigate('/customer/track')}
            >
              <SearchCheck className="h-4 w-4" /> Track Complaint
            </Button>
          </div>
        </div>
      </div>

      {/* Quick Action Cards (2x2 mobile, 4-col desktop) */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 px-0.5">Quick Actions</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={() => navigate(action.to)}
                className="group text-left rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-sm hover:border-brand-navy/40 hover:shadow-md active:scale-[0.98] transition-all flex flex-col justify-between min-h-[96px]"
              >
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${action.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="mt-3">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 leading-tight group-hover:text-brand-navy">
                    {action.label}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{action.sub}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Statistics (2 columns on mobile, 4 columns on desktop) */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 px-0.5">Ticket Summary</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.label} className="rounded-2xl border-slate-200/90">
                <CardContent className="p-3.5 sm:p-5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] sm:text-xs font-semibold text-slate-500 leading-tight">{s.label}</p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{s.value}</p>
                  </div>
                  <div className={`h-9 w-9 sm:h-11 sm:w-11 rounded-xl flex items-center justify-center shrink-0 ${s.color}`}>
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Recent Complaints */}
      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="flex flex-row items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4">
          <CardTitle className="text-base">Recent Complaints</CardTitle>
          <Link to="/customer/complaints" className="text-xs sm:text-sm font-semibold text-brand-navy hover:underline">
            View all →
          </Link>
        </CardHeader>
        <CardContent className="p-3.5 sm:p-6">
          {data.recentComplaints.length === 0 ? (
            <EmptyState
              title="No complaints submitted yet"
              description="Need installation, maintenance, or product support? Raise a complaint ticket to get started."
              action={
                <Button onClick={() => navigate('/customer/complaints/new')}>
                  <PlusCircle className="h-4 w-4" /> Submit First Complaint
                </Button>
              }
            />
          ) : (
            <>
              {/* Mobile Card List (< md) */}
              <div className="md:hidden space-y-3">
                {data.recentComplaints.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold text-brand-navy">{c.ticketId}</span>
                      <StatusBadge status={c.status} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{c.title}</h3>
                      <p className="text-xs text-slate-600 mt-0.5 truncate">{c.productName}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                      <span className="text-[11px] text-slate-500">{formatDate(c.createdAt)}</span>
                      <Link
                        to={`/customer/complaints/${c.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-brand-navy hover:underline"
                      >
                        View Details <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-3 pr-4">Ticket ID</th>
                      <th className="py-3 pr-4">Product</th>
                      <th className="py-3 pr-4">Title</th>
                      <th className="py-3 pr-4">Priority</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Submitted</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recentComplaints.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-mono font-bold text-brand-navy whitespace-nowrap">{c.ticketId}</td>
                        <td className="py-3 pr-4 font-medium text-slate-900">{c.productName}</td>
                        <td className="py-3 pr-4 text-slate-700 max-w-xs truncate">{c.title}</td>
                        <td className="py-3 pr-4"><PriorityBadge priority={c.priority} /></td>
                        <td className="py-3 pr-4"><StatusBadge status={c.status} /></td>
                        <td className="py-3 pr-4 text-slate-500 whitespace-nowrap">{formatDate(c.createdAt)}</td>
                        <td className="py-3 text-right">
                          <Link to={`/customer/complaints/${c.id}`}>
                            <Button variant="outline" size="sm">View Details</Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
