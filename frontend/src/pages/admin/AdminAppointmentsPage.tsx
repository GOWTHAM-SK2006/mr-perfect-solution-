import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState, LoadingBlock, Modal } from '@/components/ui/Feedback';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { api, extractErrorMessage } from '@/lib/api';
import { formatDate, humanizeEnum } from '@/lib/utils';
import type { ApiResponse, ServiceAppointmentDto, TechnicianDto } from '@/types/api';

export const AdminAppointmentsPage: React.FC = () => {
  const [appointments, setAppointments] = useState<ServiceAppointmentDto[]>([]);
  const [technicians, setTechnicians] = useState<TechnicianDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [rescheduleTarget, setRescheduleTarget] = useState<ServiceAppointmentDto | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newTechId, setNewTechId] = useState('');
  const [reason, setReason] = useState('');

  const [cancelTarget, setCancelTarget] = useState<ServiceAppointmentDto | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const loadAll = async () => {
    try {
      const [aRes, tRes] = await Promise.all([
        api.get<ApiResponse<ServiceAppointmentDto[]>>('/api/admin/appointments'),
        api.get<ApiResponse<TechnicianDto[]>>('/api/admin/technicians'),
      ]);
      setAppointments(aRes.data.data || []);
      setTechnicians((tRes.data.data || []).filter((t) => t.active));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  if (loading) return <LoadingBlock label="Loading service appointments..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Service Appointment Management</h1>
        <p className="text-sm text-slate-600 mt-1">
          Schedule new visits from any complaint detail page, or reschedule and cancel appointments below.
        </p>
      </div>

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-brand-navy" /> Scheduled Visits ({appointments.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {appointments.length === 0 ? (
            <EmptyState title="No service appointments scheduled" description="Open any complaint to schedule a field service appointment." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b">
                  <tr>
                    <th className="py-3 pr-3">Ticket ID</th>
                    <th className="py-3 pr-3">Customer</th>
                    <th className="py-3 pr-3">Technician</th>
                    <th className="py-3 pr-3">Date & Time</th>
                    <th className="py-3 pr-3">Location</th>
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-3 font-mono font-bold text-brand-navy">
                        <Link to={`/admin/complaints/${a.complaintId}`} className="hover:underline">{a.ticketId}</Link>
                      </td>
                      <td className="py-3 pr-3">{a.customerName}<div className="text-xs text-slate-400">{a.customerMobile}</div></td>
                      <td className="py-3 pr-3">{a.technicianName}</td>
                      <td className="py-3 pr-3 font-medium">{formatDate(a.serviceDate)} · {a.serviceTime}</td>
                      <td className="py-3 pr-3 text-xs text-slate-600 max-w-xs truncate">{a.serviceLocation}</td>
                      <td className="py-3 pr-3">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">
                          {humanizeEnum(a.status)}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-2 whitespace-nowrap">
                        {a.status !== 'CANCELLED' && a.status !== 'COMPLETED' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRescheduleTarget(a);
                                setNewDate(a.serviceDate);
                                setNewTime(a.serviceTime);
                                setNewTechId(a.technicianId);
                                setReason('');
                              }}
                            >
                              Reschedule
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setCancelTarget(a);
                                setCancelReason('');
                              }}
                            >
                              <XCircle className="h-4 w-4 text-rose-600" />
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal open={!!rescheduleTarget} onClose={() => setRescheduleTarget(null)} title="Reschedule Appointment">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!rescheduleTarget) return;
            try {
              await api.put(`/api/admin/appointments/${rescheduleTarget.id}/reschedule`, {
                technicianId: newTechId || null,
                serviceDate: newDate,
                serviceTime: newTime,
                reason,
              });
              setRescheduleTarget(null);
              await loadAll();
            } catch (err) {
              setError(extractErrorMessage(err));
            }
          }}
          className="space-y-4"
        >
          <div>
            <Label>Technician</Label>
            <Select value={newTechId} onChange={(e) => setNewTechId(e.target.value)}>
              {technicians.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>New Date *</Label><Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} required /></div>
            <div><Label>New Time *</Label><Input value={newTime} onChange={(e) => setNewTime(e.target.value)} required /></div>
          </div>
          <div><Label>Reason</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRescheduleTarget(null)}>Close</Button>
            <Button type="submit">Confirm Reschedule</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!cancelTarget} onClose={() => setCancelTarget(null)} title="Cancel Appointment">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!cancelTarget) return;
            await api.post(`/api/admin/appointments/${cancelTarget.id}/cancel`, { reason: cancelReason });
            setCancelTarget(null);
            await loadAll();
          }}
          className="space-y-4"
        >
          <div><Label>Cancellation Reason *</Label><Input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} required /></div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCancelTarget(null)}>Back</Button>
            <Button type="submit" variant="destructive">Cancel Appointment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
