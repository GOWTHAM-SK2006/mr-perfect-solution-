import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, Lock, MessageSquare, Send, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { LoadingBlock } from '@/components/ui/Feedback';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { AuthorizedAttachmentPreview } from '@/components/AuthorizedAttachmentPreview';
import { ComplaintTimeline } from '@/components/ComplaintTimeline';
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge';
import { useWebSocket } from '@/context/WebSocketContext';
import { api, extractErrorMessage } from '@/lib/api';
import { ALL_COMPLAINT_STATUSES, formatDate, formatDateTime, humanizeEnum } from '@/lib/utils';
import type { ApiResponse, ComplaintDetail, ComplaintStatus, TechnicianDto } from '@/types/api';

export const AdminComplaintDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { lastEventTimestamp } = useWebSocket();
  const [complaint, setComplaint] = useState<ComplaintDetail | null>(null);
  const [technicians, setTechnicians] = useState<TechnicianDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Status update state
  const [targetStatus, setTargetStatus] = useState<ComplaintStatus>('UNDER_REVIEW');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');

  // Assign technician
  const [assignTechId, setAssignTechId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');

  // Schedule appointment
  const [apptTechId, setApptTechId] = useState('');
  const [apptDate, setApptDate] = useState('');
  const [apptTime, setApptTime] = useState('10:00 AM - 12:00 PM');
  const [apptLocation, setApptLocation] = useState('');
  const [apptInstructions, setApptInstructions] = useState('');

  // Reply & internal notes
  const [replyText, setReplyText] = useState('');
  const [noteText, setNoteText] = useState('');
  const [techVisible, setTechVisible] = useState(true);

  const loadAll = useCallback(async () => {
    if (!id) return;
    try {
      const [cRes, tRes] = await Promise.all([
        api.get<ApiResponse<ComplaintDetail>>(`/api/admin/complaints/${id}`),
        api.get<ApiResponse<TechnicianDto[]>>('/api/admin/technicians'),
      ]);
      const c = cRes.data.data;
      setComplaint(c);
      setTargetStatus(c.status);
      setResolutionNotes(c.resolutionNotes || '');
      setApptLocation(c.installationAddress);
      if (c.assignedTechnician) {
        setAssignTechId(c.assignedTechnician.technicianId);
        setApptTechId(c.assignedTechnician.technicianId);
      }
      setTechnicians((tRes.data.data || []).filter((t) => t.active));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll, lastEventTimestamp]);

  const runAction = async (fn: () => Promise<void>, successText: string) => {
    setFeedback(null);
    try {
      await fn();
      setFeedback({ type: 'ok', text: successText });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'err', text: extractErrorMessage(err) });
    }
  };

  if (loading) return <LoadingBlock label="Loading ticket management..." />;
  if (!complaint) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/admin/complaints">
            <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4" /> Back</Button>
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-extrabold font-mono text-brand-navy">{complaint.ticketId}</h1>
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Customer: {complaint.contactName} ({complaint.contactMobile}) · Submitted {formatDateTime(complaint.createdAt)}
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Core Details */}
          <Card>
            <CardHeader><CardTitle>{complaint.title}</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-slate-50 border p-4">
                <div><span className="text-xs text-slate-500 block">Product</span><strong>{complaint.productName}</strong></div>
                <div><span className="text-xs text-slate-500 block">Category</span>{complaint.productCategory}</div>
                <div><span className="text-xs text-slate-500 block">Model / Serial</span>{complaint.productModel || '—'} / {complaint.serialNumber || '—'}</div>
                <div><span className="text-xs text-slate-500 block">Invoice / Purchase Date</span>{complaint.invoiceNumber || '—'} · {formatDate(complaint.purchaseDate)}</div>
                <div><span className="text-xs text-slate-500 block">Warranty Claimed</span>{complaint.declaredWarrantyStatus || '—'}</div>
                <div><span className="text-xs text-slate-500 block">Preferred Visit Date</span>{formatDate(complaint.preferredServiceDate)}</div>
                <div className="sm:col-span-2"><span className="text-xs text-slate-500 block">Site Address</span>{complaint.installationAddress}</div>
              </div>
              <div>
                <h4 className="font-semibold mb-1">Description</h4>
                <p className="text-slate-700 whitespace-pre-wrap">{complaint.description}</p>
              </div>
            </CardContent>
          </Card>

          {/* Attachments */}
          <Card>
            <CardHeader><CardTitle>Customer & Service Attachments ({complaint.attachments.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {complaint.attachments.length === 0 ? (
                <p className="text-sm text-slate-500">No attachments uploaded.</p>
              ) : (
                complaint.attachments.map((att) => <AuthorizedAttachmentPreview key={att.id} attachment={att} />)
              )}
            </CardContent>
          </Card>

          {/* Customer Replies */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><MessageSquare className="h-4 w-4 text-brand-navy" /> Customer Messages</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {complaint.messages.length === 0 ? (
                  <p className="text-sm text-slate-500">No messages exchanged yet.</p>
                ) : (
                  complaint.messages.map((m) => (
                    <div key={m.id} className="rounded-lg border border-slate-200 p-3 text-sm bg-slate-50">
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <strong className="text-slate-900">{m.senderName} ({m.senderRole})</strong>
                        <span>{formatDateTime(m.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{m.messageText}</p>
                    </div>
                  ))
                )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runAction(async () => {
                    await api.post(`/api/admin/complaints/${id}/reply`, { messageText: replyText });
                    setReplyText('');
                  }, 'Reply sent to customer.');
                }}
                className="space-y-2 pt-2 border-t"
              >
                <Textarea placeholder="Send customer reply..." value={replyText} onChange={(e) => setReplyText(e.target.value)} required />
                <Button type="submit" size="sm"><Send className="h-3.5 w-3.5" /> Send Reply</Button>
              </form>
            </CardContent>
          </Card>

          {/* Internal Notes */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Lock className="h-4 w-4 text-brand-accent" /> Internal Team Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {complaint.internalNotes.map((n) => (
                <div key={n.id} className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-sm">
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <strong className="text-slate-900">{n.authorName} ({n.authorRole})</strong>
                    <span>{n.technicianVisible ? 'Visible to Tech' : 'Admin Only'} · {formatDateTime(n.createdAt)}</span>
                  </div>
                  <p>{n.noteText}</p>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runAction(async () => {
                    await api.post(`/api/admin/complaints/${id}/notes`, { noteText, technicianVisible: techVisible });
                    setNoteText('');
                  }, 'Internal note added.');
                }}
                className="space-y-2 pt-2 border-t"
              >
                <Textarea placeholder="Add internal note..." value={noteText} onChange={(e) => setNoteText(e.target.value)} required />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input type="checkbox" checked={techVisible} onChange={(e) => setTechVisible(e.target.checked)} />
                    Visible to assigned technician
                  </label>
                  <Button type="submit" size="sm" variant="secondary">Add Note</Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Status History Timeline</CardTitle></CardHeader>
            <CardContent><ComplaintTimeline history={complaint.statusHistory} /></CardContent>
          </Card>
        </div>

        {/* Right Action Column */}
        <div className="space-y-6">
          {/* Update Status */}
          <Card>
            <CardHeader><CardTitle className="text-base">Update Complaint Status</CardTitle></CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runAction(async () => {
                    await api.patch(`/api/admin/complaints/${id}/status`, {
                      status: targetStatus,
                      remarks: statusRemarks,
                      resolutionNotes,
                    });
                    setStatusRemarks('');
                  }, `Complaint moved to ${humanizeEnum(targetStatus)}.`);
                }}
                className="space-y-3"
              >
                <div>
                  <Label>Status</Label>
                  <Select value={targetStatus} onChange={(e) => setTargetStatus(e.target.value as ComplaintStatus)}>
                    {ALL_COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>{humanizeEnum(s)}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Status Remarks</Label>
                  <Input placeholder="Optional transition remarks" value={statusRemarks} onChange={(e) => setStatusRemarks(e.target.value)} />
                </div>
                <div>
                  <Label>Resolution Details {targetStatus === 'RESOLVED' ? '(Required *)' : ''}</Label>
                  <Textarea
                    placeholder="Enter root cause and resolution summary..."
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    required={targetStatus === 'RESOLVED'}
                  />
                </div>
                <Button type="submit" className="w-full">Save Status Update</Button>
              </form>
            </CardContent>
          </Card>

          {/* Assign Technician */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><UserPlus className="h-4 w-4 text-brand-navy" /> Assign Technician</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runAction(async () => {
                    await api.post(`/api/admin/complaints/${id}/assign`, { technicianId: assignTechId, notes: assignNotes });
                    setAssignNotes('');
                  }, 'Technician assigned.');
                }}
                className="space-y-3"
              >
                <div>
                  <Label>Select Active Technician</Label>
                  <Select value={assignTechId} onChange={(e) => setAssignTechId(e.target.value)} required>
                    <option value="">-- Choose Technician --</option>
                    {technicians.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} ({t.employeeCode}) · {t.activeJobsCount} active
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Dispatch Instructions</Label>
                  <Input value={assignNotes} onChange={(e) => setAssignNotes(e.target.value)} placeholder="Tools or parts to carry" />
                </div>
                <Button type="submit" variant="accent" className="w-full" disabled={!assignTechId}>
                  {complaint.assignedTechnician ? 'Reassign Technician' : 'Assign Technician'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Schedule Appointment */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><CalendarPlus className="h-4 w-4 text-brand-navy" /> Schedule Appointment</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runAction(async () => {
                    await api.post(`/api/admin/complaints/${id}/appointments`, {
                      technicianId: apptTechId,
                      serviceDate: apptDate,
                      serviceTime: apptTime,
                      serviceLocation: apptLocation,
                      serviceInstructions: apptInstructions,
                    });
                  }, 'Service appointment scheduled.');
                }}
                className="space-y-3"
              >
                <div>
                  <Label>Technician</Label>
                  <Select value={apptTechId} onChange={(e) => setApptTechId(e.target.value)} required>
                    <option value="">-- Choose Technician --</option>
                    {technicians.map((t) => (
                      <option key={t.id} value={t.id}>{t.fullName}</option>
                    ))}
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Service Date</Label>
                    <Input type="date" value={apptDate} onChange={(e) => setApptDate(e.target.value)} required />
                  </div>
                  <div>
                    <Label>Time Slot</Label>
                    <Input value={apptTime} onChange={(e) => setApptTime(e.target.value)} required />
                  </div>
                </div>
                <div>
                  <Label>Service Location</Label>
                  <Input value={apptLocation} onChange={(e) => setApptLocation(e.target.value)} required />
                </div>
                <div>
                  <Label>Instructions</Label>
                  <Textarea value={apptInstructions} onChange={(e) => setApptInstructions(e.target.value)} />
                </div>
                <Button type="submit" variant="outline" className="w-full" disabled={!apptTechId || !apptDate}>
                  Schedule Visit
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
