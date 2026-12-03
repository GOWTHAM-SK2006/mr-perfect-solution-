import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, SearchCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { EmptyState, LoadingBlock } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/StatusBadge';
import { useWebSocket } from '@/context/WebSocketContext';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { ApiResponse, ComplaintStatus, ComplaintSummary, PagedResponse } from '@/types/api';

const STAGE_STEPS: { label: string; statuses: ComplaintStatus[] }[] = [
  { label: 'Submitted', statuses: ['NEW'] },
  { label: 'Review', statuses: ['UNDER_REVIEW'] },
  { label: 'Assigned', statuses: ['ASSIGNED', 'SCHEDULED'] },
  { label: 'In Progress', statuses: ['IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'WAITING_FOR_PARTS'] },
  { label: 'Resolved', statuses: ['RESOLVED', 'CLOSED'] },
];

function getStageIndex(status: ComplaintStatus): number {
  if (status === 'REJECTED') return -1;
  const idx = STAGE_STEPS.findIndex((s) => s.statuses.includes(status));
  return idx === -1 ? 0 : idx;
}

export const CustomerTrackPage: React.FC = () => {
  const [items, setItems] = useState<ComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [ticketQuery, setTicketQuery] = useState('');
  const { lastEventTimestamp } = useWebSocket();

  useEffect(() => {
    api
      .get<ApiResponse<PagedResponse<ComplaintSummary>>>('/api/customer/complaints?page=0&size=30')
      .then((res) => setItems(res.data.data.items))
      .finally(() => setLoading(false));
  }, [lastEventTimestamp]);

  const matchingTickets = useMemo(() => {
    if (!ticketQuery.trim()) return items;
    const q = ticketQuery.trim().toLowerCase();
    return items.filter(
      (i) =>
        i.ticketId.toLowerCase().includes(q) ||
        i.productName.toLowerCase().includes(q) ||
        i.title.toLowerCase().includes(q)
    );
  }, [items, ticketQuery]);

  if (loading) return <LoadingBlock label="Loading live ticket status..." />;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Track Complaint</h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Check live status progress, technician dispatch, and resolution updates.
        </p>
      </div>

      {/* Instant Ticket Lookup */}
      <Card className="rounded-2xl border-brand-navy/20 bg-white">
        <CardContent className="p-4">
          <div className="relative">
            <SearchCheck className="h-5 w-5 text-brand-navy absolute left-3.5 top-3" />
            <Input
              className="pl-11"
              placeholder="Enter Ticket ID (e.g. MPS-2026-00001) or product..."
              value={ticketQuery}
              onChange={(e) => setTicketQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {matchingTickets.length === 0 ? (
        <EmptyState
          title="No tickets matched"
          description="Enter a valid Ticket ID belonging to your account or submit a new service request."
          action={
            <Link to="/customer/complaints/new">
              <Button>Submit New Complaint</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3.5">
          {matchingTickets.map((c) => {
            const currentStage = getStageIndex(c.status);
            return (
              <Card key={c.id} className="rounded-2xl border-slate-200/90 overflow-hidden">
                <CardContent className="p-4 space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-sm font-extrabold text-brand-navy">{c.ticketId}</span>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5 break-words">{c.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {c.productName} · {formatDate(c.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>

                  {/* Compact Mobile Milestone Bar */}
                  {currentStage >= 0 ? (
                    <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                      <div className="grid grid-cols-5 gap-1">
                        {STAGE_STEPS.map((st, idx) => {
                          const done = idx <= currentStage;
                          return (
                            <div key={st.label} className="flex flex-col items-center text-center gap-1">
                              <div className="w-full flex items-center">
                                <div
                                  className={`h-1.5 w-full rounded-full ${
                                    done ? 'bg-brand-navy' : 'bg-slate-200'
                                  }`}
                                />
                              </div>
                              <div className="flex items-center gap-0.5 text-[10px] font-semibold leading-tight">
                                {done ? (
                                  <CheckCircle2 className="h-3 w-3 text-brand-navy shrink-0 hidden sm:inline" />
                                ) : (
                                  <Clock className="h-3 w-3 text-slate-400 shrink-0 hidden sm:inline" />
                                )}
                                <span className={done ? 'text-brand-navy font-bold' : 'text-slate-400'}>
                                  {st.label}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
                      Ticket marked as rejected. Tap below for remarks.
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-slate-500">
                      {c.assignedTechnician
                        ? `Technician: ${c.assignedTechnician.fullName}`
                        : 'Technician assignment pending'}
                    </span>
                    <Link to={`/customer/complaints/${c.id}`}>
                      <Button size="sm" variant="default" className="rounded-xl">
                        Full Timeline <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

