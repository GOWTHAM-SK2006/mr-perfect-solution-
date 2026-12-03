import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MapPin, Phone, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState, LoadingBlock } from '@/components/ui/Feedback';
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge';
import { useWebSocket } from '@/context/WebSocketContext';
import { api, extractErrorMessage } from '@/lib/api';
import { formatDate, humanizeEnum } from '@/lib/utils';
import type { ApiResponse, TechnicianAssignmentDto } from '@/types/api';

export const TechnicianDashboardPage: React.FC = () => {
  const { lastEventTimestamp } = useWebSocket();
  const [assignments, setAssignments] = useState<TechnicianAssignmentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    try {
      const res = await api.get<ApiResponse<TechnicianAssignmentDto[]>>('/api/technician/assignments');
      setAssignments(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments, lastEventTimestamp]);

  const handleAccept = async (assignmentId: string) => {
    setError(null);
    try {
      await api.post(`/api/technician/assignments/${assignmentId}/accept`);
      await loadAssignments();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (loading) return <LoadingBlock label="Loading your assigned service jobs..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Technician Field Jobs</h1>
        <p className="text-sm text-slate-600 mt-1">
          View assigned complaints, customer site locations, update repair status, and upload service photos.
        </p>
      </div>

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-brand-navy" /> Assigned Jobs ({assignments.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {assignments.length === 0 ? (
            <EmptyState title="No jobs assigned to you yet" description="New dispatches from the Admin team will appear here automatically." />
          ) : (
            <div className="space-y-3">
              {assignments.map((a) => (
                <div key={a.assignmentId} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-brand-navy">{a.ticketId}</span>
                      <StatusBadge status={a.complaintStatus} />
                      <PriorityBadge priority={a.priority} />
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                        Job: {humanizeEnum(a.assignmentStatus)}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900">{a.title}</h3>
                    <p className="text-xs text-slate-600">
                      Product: <strong>{a.productName}</strong> · Issue: {a.complaintCategory}
                    </p>
                    <div className="flex flex-wrap gap-4 text-xs text-slate-600 pt-1">
                      <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {a.customerName} ({a.customerMobile})</span>
                      <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {a.installationAddress}</span>
                    </div>
                    <p className="text-[11px] text-slate-400">Assigned: {formatDate(a.assignedAt)}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {a.assignmentStatus === 'ASSIGNED' && (
                      <Button size="sm" variant="accent" onClick={() => void handleAccept(a.assignmentId)}>
                        <CheckCircle2 className="h-4 w-4" /> Accept Job
                      </Button>
                    )}
                    <Link to={`/technician/assignments/${a.assignmentId}`}>
                      <Button size="sm" variant="outline">Open Workspace →</Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
