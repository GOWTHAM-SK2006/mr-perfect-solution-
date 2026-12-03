import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  MessageSquare,
  Paperclip,
  Phone,
  Send,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { LoadingBlock } from '@/components/ui/Feedback';
import { Textarea } from '@/components/ui/FormControls';
import { AuthorizedAttachmentPreview } from '@/components/AuthorizedAttachmentPreview';
import { CustomerProgressTimeline } from '@/components/ComplaintTimeline';
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge';
import { useWebSocket } from '@/context/WebSocketContext';
import { api, extractErrorMessage } from '@/lib/api';
import { cn, formatDate, formatDateTime, humanizeEnum } from '@/lib/utils';
import type { ApiResponse, ComplaintDetail } from '@/types/api';

export const CustomerComplaintDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lastEventTimestamp } = useWebSocket();
  const [complaint, setComplaint] = useState<ComplaintDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [messageText, setMessageText] = useState('');
  const [messageFiles, setMessageFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get<ApiResponse<ComplaintDetail>>(`/api/customer/complaints/${id}`);
      setComplaint(res.data.data);
      setError(null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load complaint details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail, lastEventTimestamp]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !messageText.trim()) return;
    setSending(true);
    setError(null);
    try {
      if (messageFiles.length > 0) {
        const fd = new FormData();
        fd.append('messageText', messageText.trim());
        messageFiles.forEach((f) => fd.append('attachments', f));
        await api.post(`/api/customer/complaints/${id}/messages`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post(`/api/customer/complaints/${id}/messages`, { messageText: messageText.trim() });
      }
      setMessageText('');
      setMessageFiles([]);
      await loadDetail();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading complaint timeline..." />;
  if (error && !complaint) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-800">
        <p className="font-semibold">{error}</p>
        <Link to="/customer/complaints" className="inline-block mt-3 text-sm underline font-medium">
          Back to My Complaints
        </Link>
      </div>
    );
  }
  if (!complaint) return null;

  return (
    <div className="space-y-4 sm:space-y-5 max-w-5xl mx-auto">
      {/* TOP BAR */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl min-h-[38px]"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <span className="text-xs text-slate-500">Submitted {formatDate(complaint.createdAt)}</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl sm:text-2xl font-extrabold font-mono text-brand-navy break-all">
            {complaint.ticketId}
          </h1>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      {/* Mobile: Strictly stacked 1..6 single-column cards; Desktop (lg:): Clean 2-col layout */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
        {/* CARD 1: Complaint Information */}
        <Card className="rounded-2xl border-slate-200/90 lg:col-span-7">
          <CardHeader className="px-4 sm:px-6 py-3.5 sm:py-4">
            <CardTitle className="text-base sm:text-lg text-slate-900">Complaint Information</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 space-y-4 text-sm">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Complaint Title</span>
              <h2 className="text-base font-bold text-slate-900 mt-0.5 break-words">{complaint.title}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <div>
                <span className="text-xs text-slate-500 block">Product Name</span>
                <strong className="text-slate-900">{complaint.productName}</strong>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Product Category</span>
                <span className="font-medium text-slate-800">{complaint.productCategory}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Issue Type</span>
                <span className="font-medium text-slate-800">{complaint.complaintCategory}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Serial / Model Number</span>
                <span className="font-medium text-slate-800">
                  {complaint.serialNumber || '—'} / {complaint.productModel || '—'}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Invoice Number</span>
                <span className="font-medium text-slate-800">{complaint.invoiceNumber || '—'}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Service Location</span>
                <span className="font-medium text-slate-800">{complaint.serviceLocation}</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Problem Description</h4>
              <p className="text-slate-700 whitespace-pre-wrap leading-relaxed break-words">{complaint.description}</p>
            </div>

            {complaint.resolutionNotes && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                <h4 className="font-bold text-emerald-900 text-sm">Resolution Details</h4>
                <p className="text-emerald-800 text-sm mt-1 whitespace-pre-wrap break-words">{complaint.resolutionNotes}</p>
                {complaint.resolvedAt && (
                  <p className="text-xs text-emerald-700 mt-1">Resolved on {formatDateTime(complaint.resolvedAt)}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* CARD 2: Complaint Progress */}
        <Card className="rounded-2xl border-slate-200/90 lg:col-span-7">
          <CardHeader className="px-4 sm:px-6 py-3.5 sm:py-4">
            <CardTitle className="text-base sm:text-lg">Complaint Progress</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <CustomerProgressTimeline currentStatus={complaint.status} history={complaint.statusHistory} />
          </CardContent>
        </Card>

        {/* CARD 3: Assigned Technician */}
        <Card className="rounded-2xl border-slate-200/90 lg:col-span-5 lg:col-start-8 lg:row-start-1">
          <CardHeader className="px-4 sm:px-6 py-3.5 sm:py-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <UserCheck className="h-4 w-4 text-brand-navy" /> Assigned Technician
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-5 text-sm">
            {complaint.assignedTechnician ? (
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 text-base">{complaint.assignedTechnician.fullName}</p>
                    <p className="text-xs text-slate-500">
                      ID: {complaint.assignedTechnician.employeeCode} · {complaint.assignedTechnician.specialization}
                    </p>
                  </div>
                  <StatusBadge status={complaint.status} />
                </div>
                <a
                  href={`tel:${complaint.assignedTechnician.mobileNumber}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-navy/10 text-brand-navy px-3.5 py-2 text-xs font-bold hover:bg-brand-navy/15 transition-colors"
                >
                  <Phone className="h-3.5 w-3.5" /> {complaint.assignedTechnician.mobileNumber}
                </a>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 text-slate-500 py-1">
                <Wrench className="h-4 w-4 shrink-0" />
                <span>Awaiting technician assignment</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* CARD 4: Service Appointment */}
        <Card className="rounded-2xl border-slate-200/90 lg:col-span-5 lg:col-start-8 lg:row-start-2">
          <CardHeader className="px-4 sm:px-6 py-3.5 sm:py-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-4 w-4 text-brand-navy" /> Service Appointment
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-5 space-y-3 text-sm">
            {complaint.appointments.length === 0 ? (
              <p className="text-slate-500">No appointment scheduled yet.</p>
            ) : (
              complaint.appointments.map((appt) => (
                <div key={appt.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="font-bold text-brand-navy">{formatDate(appt.serviceDate)}</span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                      {humanizeEnum(appt.status)}
                    </span>
                  </div>
                  <p className="text-slate-800 font-medium">Time: {appt.serviceTime}</p>
                  <p className="text-xs text-slate-600 flex items-start gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                    <span className="break-words">{appt.serviceLocation}</span>
                  </p>
                  {appt.serviceInstructions && (
                    <p className="text-xs text-slate-600 italic pt-1">{appt.serviceInstructions}</p>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* CARD 5: Uploaded Attachments */}
        <Card className="rounded-2xl border-slate-200/90 lg:col-span-5 lg:col-start-8 lg:row-start-3">
          <CardHeader className="px-4 sm:px-6 py-3.5 sm:py-4">
            <CardTitle className="text-base">
              Uploaded Attachments ({complaint.attachments.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-5 space-y-2.5">
            {complaint.attachments.length === 0 ? (
              <p className="text-sm text-slate-500">No attachments uploaded.</p>
            ) : (
              complaint.attachments.map((att) => <AuthorizedAttachmentPreview key={att.id} attachment={att} />)
            )}
          </CardContent>
        </Card>

        {/* CARD 6: Customer Support Messages (Chat Style) */}
        <Card className="rounded-2xl border-slate-200/90 lg:col-span-7">
          <CardHeader className="px-4 sm:px-6 py-3.5 sm:py-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <MessageSquare className="h-4 w-4 text-brand-navy" /> Customer Support Messages
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3.5 sm:p-6 space-y-4">
            <div className="space-y-3 max-h-[420px] overflow-y-auto rounded-2xl bg-slate-50/90 border border-slate-100 p-3 sm:p-4">
              {complaint.messages.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  No messages yet. Send a message below to chat with our support team.
                </p>
              ) : (
                complaint.messages.map((m) => {
                  const isCustomer = m.senderRole === 'CUSTOMER';
                  return (
                    <div
                      key={m.id}
                      className={cn('flex flex-col', isCustomer ? 'items-end' : 'items-start')}
                    >
                      <div
                        className={cn(
                          'max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm shadow-xs space-y-1.5',
                          isCustomer
                            ? 'bg-brand-navy text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm'
                        )}
                      >
                        <div className="flex items-center justify-between gap-3 text-[11px]">
                          <span className={cn('font-bold', isCustomer ? 'text-brand-sky' : 'text-brand-navy')}>
                            {m.senderName} ({m.senderRole})
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap break-words leading-relaxed">{m.messageText}</p>
                        {m.attachments.length > 0 && (
                          <div className="pt-1.5 space-y-2 text-slate-900">
                            {m.attachments.map((att) => (
                              <AuthorizedAttachmentPreview key={att.id} attachment={att} />
                            ))}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 px-1">
                        {formatDateTime(m.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSendMessage} className="space-y-3 pt-1">
              <Textarea
                rows={3}
                placeholder="Write a message to support (never include DVR/camera passwords)..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                required
              />

              {messageFiles.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {messageFiles.map((f, idx) => (
                    <span
                      key={`${f.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
                    >
                      <span className="truncate max-w-[160px]">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => setMessageFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600"
                        aria-label={`Remove ${f.name}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <label className="cursor-pointer inline-flex items-center justify-center sm:justify-start gap-2 min-h-[42px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 hover:bg-slate-100">
                  <Paperclip className="h-4 w-4 text-brand-navy" />
                  <span>{messageFiles.length ? `${messageFiles.length} file(s) selected` : 'Attach Photo / PDF'}</span>
                  <input
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    className="hidden"
                    onChange={(e) => setMessageFiles(Array.from(e.target.files || []))}
                  />
                </label>

                <Button
                  type="submit"
                  className="w-full sm:w-auto min-h-[44px] rounded-xl"
                  disabled={sending || !messageText.trim()}
                >
                  <Send className="h-4 w-4" /> {sending ? 'Sending...' : 'Send Message'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
