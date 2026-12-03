import React from 'react';
import { Check, CheckCircle2, Circle, Clock } from 'lucide-react';
import type { ComplaintStatus, StatusHistoryDto } from '@/types/api';
import { cn, formatDateTime, humanizeEnum } from '@/lib/utils';

export const ComplaintTimeline: React.FC<{ history: StatusHistoryDto[] }> = ({ history }) => {
  if (!history.length) {
    return <p className="text-sm text-slate-500">No status updates recorded yet.</p>;
  }

  return (
    <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
      {history.map((item, idx) => {
        const isLast = idx === history.length - 1;
        return (
          <div key={item.id} className="relative">
            <span
              className={`absolute -left-6 top-0.5 flex h-5 w-5 items-center justify-center rounded-full border ${
                isLast
                  ? 'border-brand-navy bg-brand-navy text-white'
                  : 'border-brand-navy/40 bg-white text-brand-navy'
              }`}
            >
              {isLast ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3 w-3" />}
            </span>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-slate-900">
                  {item.previousStatus ? `${humanizeEnum(item.previousStatus)} -> ` : ''}
                  <span className="text-brand-navy">{humanizeEnum(item.newStatus)}</span>
                </div>
                <span className="text-xs text-slate-500">{formatDateTime(item.createdAt)}</span>
              </div>
              {item.remarks && <p className="mt-1 text-sm text-slate-700">{item.remarks}</p>}
              <p className="mt-1 text-xs text-slate-500">
                Updated by {item.changedByName} ({item.changedByRole})
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface MilestoneDef {
  key: ComplaintStatus;
  title: string;
}

const CUSTOMER_MILESTONES: MilestoneDef[] = [
  { key: 'NEW', title: 'Complaint Submitted' },
  { key: 'UNDER_REVIEW', title: 'Under Review' },
  { key: 'ASSIGNED', title: 'Technician Assigned' },
  { key: 'SCHEDULED', title: 'Service Scheduled' },
  { key: 'IN_PROGRESS', title: 'In Progress' },
  { key: 'RESOLVED', title: 'Resolved' },
  { key: 'CLOSED', title: 'Closed' },
];

const STATUS_RANK: Record<ComplaintStatus, number> = {
  NEW: 0,
  UNDER_REVIEW: 1,
  ASSIGNED: 2,
  SCHEDULED: 3,
  IN_PROGRESS: 4,
  WAITING_FOR_CUSTOMER: 4,
  WAITING_FOR_PARTS: 4,
  RESOLVED: 5,
  CLOSED: 6,
  REJECTED: -1,
};

export const CustomerProgressTimeline: React.FC<{
  currentStatus: ComplaintStatus;
  history: StatusHistoryDto[];
}> = ({ currentStatus, history }) => {
  const currentRank = STATUS_RANK[currentStatus] ?? 0;

  const latestByStatus = new Map<ComplaintStatus, StatusHistoryDto>();
  for (const h of history) {
    latestByStatus.set(h.newStatus, h);
  }

  return (
    <div className="space-y-5">
      {/* 7-Stage Vertical Progress Timeline */}
      <div className="relative pl-7 space-y-4 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
        {CUSTOMER_MILESTONES.map((step, idx) => {
          const entry = latestByStatus.get(step.key);
          const reached = Boolean(entry) || (currentRank >= idx && currentRank >= 0);
          const isCurrent = currentStatus === step.key;

          return (
            <div key={step.key} className="relative">
              <span
                className={cn(
                  'absolute -left-7 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors',
                  isCurrent
                    ? 'border-brand-navy bg-brand-navy text-white ring-4 ring-brand-sky/30'
                    : reached
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-slate-300'
                )}
              >
                {reached ? (
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                ) : (
                  <Circle className="h-2.5 w-2.5 fill-current" />
                )}
              </span>

              <div className={cn('min-w-0', !reached && 'opacity-60')}>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <p className={cn('text-sm font-bold', isCurrent ? 'text-brand-navy' : 'text-slate-900')}>
                    {step.title}
                  </p>
                  {entry && (
                    <span className="text-[11px] text-slate-500">{formatDateTime(entry.createdAt)}</span>
                  )}
                </div>
                {entry?.remarks && (
                  <p className="text-xs text-slate-600 mt-0.5 break-words">{entry.remarks}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Update Log (shows intermediate notes like WAITING_FOR_CUSTOMER / PARTS / REJECTED) */}
      {history.length > 0 && (
        <div className="pt-3 border-t border-slate-100">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            Activity Log ({history.length})
          </p>
          <div className="space-y-2">
            {[...history].reverse().map((item) => (
              <div key={item.id} className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-bold text-slate-800">{humanizeEnum(item.newStatus)}</span>
                  <span className="text-slate-400">{formatDateTime(item.createdAt)}</span>
                </div>
                {item.remarks && <p className="text-slate-600 mt-1 break-words">{item.remarks}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
