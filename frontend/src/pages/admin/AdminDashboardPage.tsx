import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderClock,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { LoadingBlock } from '@/components/ui/Feedback';
import { useWebSocket } from '@/context/WebSocketContext';
import { api } from '@/lib/api';
import type { AdminDashboardDto, ApiResponse } from '@/types/api';

const CHART_COLORS = ['#00486A', '#78CDF2', '#EA580C', '#059669', '#6366F1', '#D97706', '#0D9488', '#64748B'];

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<AdminDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const { lastEventTimestamp } = useWebSocket();

  useEffect(() => {
    api
      .get<ApiResponse<AdminDashboardDto>>('/api/admin/dashboard')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, [lastEventTimestamp]);

  if (loading) return <LoadingBlock label="Loading analytics dashboard..." />;
  if (!data) return null;

  const kpis = [
    { label: 'Total Customers', value: data.totalCustomers, icon: Users, accent: 'bg-sky-50 text-brand-navy' },
    { label: 'Total Complaints', value: data.totalComplaints, icon: ClipboardList, accent: 'bg-slate-100 text-slate-800' },
    { label: 'New Complaints', value: data.newComplaints, icon: AlertTriangle, accent: 'bg-blue-50 text-blue-700' },
    { label: 'Pending Complaints', value: data.pendingComplaints, icon: Clock, accent: 'bg-amber-50 text-amber-700' },
    { label: 'Under Review', value: data.underReviewComplaints, icon: FolderClock, accent: 'bg-indigo-50 text-indigo-700' },
    { label: 'Assigned / Scheduled', value: data.assignedComplaints, icon: UserCheck, accent: 'bg-violet-50 text-violet-700' },
    { label: 'In Progress', value: data.inProgressComplaints, icon: Wrench, accent: 'bg-orange-50 text-orange-700' },
    { label: 'Resolved Complaints', value: data.resolvedComplaints, icon: CheckCircle2, accent: 'bg-emerald-50 text-emerald-700' },
    { label: 'Closed Complaints', value: data.closedComplaints, icon: CheckCircle2, accent: 'bg-slate-200 text-slate-800' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Admin Operations Dashboard</h1>
          <p className="text-sm text-slate-600 mt-1">Real-time complaints, SLA health, and service performance.</p>
        </div>
        <Link
          to="/admin/complaints"
          className="inline-flex items-center rounded-lg bg-brand-navy px-4 py-2 text-sm font-semibold text-white hover:bg-brand-navy-dark"
        >
          Manage All Complaints →
        </Link>
      </div>

      {data.slaBreachedCount > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-rose-900">
            <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0" />
            <div>
              <p className="font-bold text-sm">SLA Threshold Alert</p>
              <p className="text-xs text-rose-700">
                {data.slaBreachedCount} open complaint(s) have exceeded the configured pending SLA threshold.
              </p>
            </div>
          </div>
          <Link to="/admin/complaints" className="text-xs font-bold text-rose-800 underline shrink-0">
            Review Now
          </Link>
        </div>
      )}

      {/* 9 Required KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label}>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">{k.label}</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">{k.value}</p>
                </div>
                <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${k.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Resolution Performance Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand-navy" /> Resolution Performance
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Resolution Rate</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">{data.resolutionRatePercent}%</p>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Avg. Time to Resolve</p>
            <p className="text-2xl font-extrabold text-brand-navy mt-1">{data.avgResolutionHours} hrs</p>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs text-slate-500">SLA Overdue Tickets</p>
            <p className="text-2xl font-extrabold text-rose-700 mt-1">{data.slaBreachedCount}</p>
          </div>
        </CardContent>
      </Card>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Complaints by Month</CardTitle></CardHeader>
          <CardContent className="h-72">
            {data.complaintsByMonth.length === 0 ? (
              <p className="text-sm text-slate-500 pt-10 text-center">No monthly complaint data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.complaintsByMonth}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" name="Complaints" fill="#00486A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Complaints by Product</CardTitle></CardHeader>
          <CardContent className="h-72">
            {data.complaintsByProduct.length === 0 ? (
              <p className="text-sm text-slate-500 pt-10 text-center">No product complaint data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.complaintsByProduct} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} fontSize={12} />
                  <YAxis type="category" dataKey="label" width={140} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="count" name="Tickets" fill="#EA580C" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Complaints by Category</CardTitle></CardHeader>
          <CardContent className="h-72">
            {data.complaintsByCategory.length === 0 ? (
              <p className="text-sm text-slate-500 pt-10 text-center">No category data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.complaintsByCategory}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
                    label
                  >
                    {data.complaintsByCategory.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Technician Performance</CardTitle></CardHeader>
          <CardContent className="h-72">
            {data.technicianPerformance.length === 0 ? (
              <p className="text-sm text-slate-500 pt-10 text-center">No technicians added yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.technicianPerformance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="technicianName" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="assignedJobs" name="Total Assigned" fill="#00486A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolvedJobs" name="Resolved" fill="#059669" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="activeJobs" name="Active" fill="#EA580C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
