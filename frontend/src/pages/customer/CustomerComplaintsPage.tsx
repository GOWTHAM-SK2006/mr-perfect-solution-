import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, ChevronRight, PlusCircle, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { EmptyState, LoadingBlock } from '@/components/ui/Feedback';
import { Input, Select } from '@/components/ui/FormControls';
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge';
import { useWebSocket } from '@/context/WebSocketContext';
import { api } from '@/lib/api';
import { ALL_COMPLAINT_STATUSES, formatDate, humanizeEnum } from '@/lib/utils';
import type { ApiResponse, ComplaintSummary, PagedResponse } from '@/types/api';

const PAGE_SIZE = 10;

export const CustomerComplaintsPage: React.FC = () => {
  const [items, setItems] = useState<ComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [isLast, setIsLast] = useState(true);
  const [totalElements, setTotalElements] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const { lastEventTimestamp } = useWebSocket();
  const navigate = useNavigate();

  const loadComplaints = useCallback(async (pageToLoad: number, append: boolean) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const res = await api.get<ApiResponse<PagedResponse<ComplaintSummary>>>(
        `/api/customer/complaints?page=${pageToLoad}&size=${PAGE_SIZE}`
      );
      const data = res.data.data;
      setItems((prev) => (append ? [...prev, ...data.items] : data.items));
      setPage(data.page);
      setIsLast(data.last);
      setTotalElements(data.totalElements);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void loadComplaints(0, false);
  }, [loadComplaints, lastEventTimestamp]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (dateFilter) {
        const createdDay = item.createdAt ? new Date(item.createdAt).toISOString().slice(0, 10) : '';
        if (createdDay !== dateFilter) return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          item.ticketId.toLowerCase().includes(q) ||
          item.productName.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.complaintCategory.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, search, statusFilter, dateFilter]);

  const hasActiveFilters = Boolean(search.trim() || statusFilter || dateFilter);

  if (loading) return <LoadingBlock label="Loading your complaints..." />;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">My Complaints</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {totalElements} total support {totalElements === 1 ? 'ticket' : 'tickets'}
          </p>
        </div>
        <Button
          variant="accent"
          className="w-full sm:w-auto min-h-[44px] rounded-xl"
          onClick={() => navigate('/customer/complaints/new')}
        >
          <PlusCircle className="h-4 w-4" /> New Complaint
        </Button>
      </div>

      {/* Filters Card */}
      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="p-3.5 sm:p-5 border-b border-slate-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            <div className="relative sm:col-span-2">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3" />
              <Input
                className="pl-10"
                placeholder="Search Ticket ID (MPS-...), product, or title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              {ALL_COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {humanizeEnum(s)}
                </option>
              ))}
            </Select>

            <div className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Calendar className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-3 pointer-events-none" />
                <Input
                  type="date"
                  aria-label="Filter by submission date"
                  className="pl-10"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                />
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('');
                    setDateFilter('');
                  }}
                  className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                  title="Clear filters"
                  aria-label="Clear filters"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5">
          {filtered.length === 0 ? (
            <EmptyState
              title="No matching complaints"
              description="Submit a new service complaint or adjust your Ticket ID, status, or date filters."
              action={
                <Button onClick={() => navigate('/customer/complaints/new')}>Submit Complaint</Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {filtered.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs hover:border-brand-navy/40 hover:shadow-sm transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-sm font-extrabold text-brand-navy block truncate">
                        {c.ticketId}
                      </span>
                      <p className="text-xs text-slate-500 mt-0.5">Submitted {formatDate(c.createdAt)}</p>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                      <StatusBadge status={c.status} />
                      <PriorityBadge priority={c.priority} />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug break-words">
                      {c.title}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span className="font-medium text-slate-800">{c.productName}</span>
                      <span className="text-slate-300">•</span>
                      <span>{c.complaintCategory}</span>
                    </div>
                    {c.assignedTechnician && (
                      <p className="text-xs text-brand-navy font-medium mt-1">
                        Technician: {c.assignedTechnician.fullName}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                    <Link to={`/customer/complaints/${c.id}`} className="w-full sm:w-auto">
                      <Button variant="outline" className="w-full sm:w-auto min-h-[42px] rounded-xl justify-between sm:justify-center">
                        <span>View Complaint</span>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}

              {!isLast && (
                <div className="pt-2 flex justify-center">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full sm:w-auto min-h-[44px] rounded-xl"
                    disabled={loadingMore}
                    onClick={() => void loadComplaints(page + 1, true)}
                  >
                    {loadingMore ? 'Loading more tickets...' : 'Load More Complaints'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
