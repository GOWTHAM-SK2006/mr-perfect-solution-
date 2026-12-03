import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, Phone, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { LoadingBlock } from '@/components/ui/Feedback';
import { Label, Select, Textarea } from '@/components/ui/FormControls';
import { AuthorizedAttachmentPreview } from '@/components/AuthorizedAttachmentPreview';
import { ComplaintTimeline } from '@/components/ComplaintTimeline';
import { PriorityBadge, StatusBadge } from '@/components/StatusBadge';
import { api, extractErrorMessage } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/utils';
import type { ApiResponse, ComplaintDetail, ComplaintStatus } from '@/types/api';

export const TechnicianAssignmentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [complaint, setComplaint] = useState<ComplaintDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [status, setStatus] = useState<ComplaintStatus>('IN_PROGRESS');
  const [serviceNotes, setServiceNotes] = useState('');
  const [repairDetails, setRepairDetails] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [uploading, setUploading] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get<ApiResponse<ComplaintDetail>>(`/api/technician/assignments/${id}`);
      const c = res.data.data;
      setComplaint(c);
      if (['IN_PROGRESS', 'WAITING_FOR_PARTS', 'WAITING_FOR_CUSTOMER', 'RESOLVED'].includes(c.status)) {
        setStatus(c.status);
      }
      setRepairDetails(c.resolutionNotes || '');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setFeedback(null);
    try {
      await api.patch(`/api/technician/assignments/${id}/status`, {
        status,
        serviceNotes,
        repairDetails,
      });
      setFeedback({ type: 'ok', text: `Work status updated to ${status.replace(/_/g, ' ')}.` });
      await loadDetail();
    } catch (err) {
      setFeedback({ type: 'err', text: extractErrorMessage(err) });
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !noteInput.trim()) return;
    setFeedback(null);
    try {
      await api.post(`/api/technician/assignments/${id}/notes`, { noteText: noteInput.trim() });
      setNoteInput('');
      setFeedback({ type: 'ok', text: 'Service note recorded.' });
      await loadDetail();
    } catch (err) {
      setFeedback({ type: 'err', text: extractErrorMessage(err) });
    }
  };

  const handleUploadPhoto = async (file: File) => {
    if (!id) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.post(`/api/technician/assignments/${id}/attachments`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFeedback({ type: 'ok', text: 'Service photograph uploaded.' });
      await loadDetail();
    } catch (err) {
      setFeedback({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading assignment details..." />;
  if (!complaint) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/technician">
            <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4" /> Back to Jobs</Button>
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-extrabold font-mono text-brand-navy">{complaint.ticketId}</h1>
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{complaint.productName} · {complaint.complaintCategory}</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await api.post(`/api/technician/assignments/${id}/accept`);
            setFeedback({ type: 'ok', text: 'Assignment accepted.' });
            await loadDetail();
          }}
        >
          <CheckCircle2 className="h-4 w-4" /> Accept Job
        </Button>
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
          <Card>
            <CardHeader><CardTitle>{complaint.title}</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="rounded-lg bg-slate-50 border p-4 grid sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-xs text-slate-500 block">Customer</span>
                  <strong className="flex items-center gap-1.5 mt-0.5"><Phone className="h-3.5 w-3.5" /> {complaint.contactName} ({complaint.contactMobile})</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Preferred Visit Date</span>
                  <strong>{formatDate(complaint.preferredServiceDate)}</strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-xs text-slate-500 block">Service Address</span>
                  <span className="flex items-start gap-1.5 mt-0.5"><MapPin className="h-4 w-4 text-brand-navy shrink-0 mt-0.5" /> {complaint.installationAddress}</span>
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-1">Issue Description</h4>
                <p className="text-slate-700 whitespace-pre-wrap">{complaint.description}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Attachments & Service Photographs</CardTitle>
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-brand-navy text-white px-3 py-1.5 text-xs font-semibold hover:bg-brand-navy-dark">
                <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading...' : 'Upload Service Photo'}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    if (e.target.files?.[0]) void handleUploadPhoto(e.target.files[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {complaint.attachments.length === 0 ? (
                <p className="text-sm text-slate-500">No attachments available.</p>
              ) : (
                complaint.attachments.map((att) => <AuthorizedAttachmentPreview key={att.id} attachment={att} />)
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Service Notes</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {complaint.internalNotes.map((n) => (
                <div key={n.id} className="rounded-lg border bg-slate-50 p-3 text-sm">
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <strong className="text-slate-900">{n.authorName}</strong>
                    <span>{formatDateTime(n.createdAt)}</span>
                  </div>
                  <p>{n.noteText}</p>
                </div>
              ))}
              <form onSubmit={handleAddNote} className="space-y-2 pt-2 border-t">
                <Textarea placeholder="Add field visit observation or diagnostic note..." value={noteInput} onChange={(e) => setNoteInput(e.target.value)} required />
                <Button type="submit" size="sm" variant="secondary">Add Service Note</Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Update Work Status & Repair Details</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleStatusUpdate} className="space-y-3">
                <div>
                  <Label>Work Status</Label>
                  <Select value={status} onChange={(e) => setStatus(e.target.value as ComplaintStatus)}>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="WAITING_FOR_PARTS">Waiting For Parts</option>
                    <option value="WAITING_FOR_CUSTOMER">Waiting For Customer</option>
                    <option value="RESOLVED">Mark Work Completed (Resolved)</option>
                  </Select>
                </div>
                <div>
                  <Label>Field Service Notes</Label>
                  <Textarea value={serviceNotes} onChange={(e) => setServiceNotes(e.target.value)} placeholder="On-site check summary..." />
                </div>
                <div>
                  <Label>Repair / Resolution Details {status === 'RESOLVED' ? '(Required *)' : ''}</Label>
                  <Textarea
                    value={repairDetails}
                    onChange={(e) => setRepairDetails(e.target.value)}
                    placeholder="Parts replaced, cable tested, live feed verified..."
                    required={status === 'RESOLVED'}
                  />
                </div>
                <Button type="submit" variant="accent" className="w-full">
                  {status === 'RESOLVED' ? 'Mark Work Completed' : 'Update Job Status'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Status History</CardTitle></CardHeader>
            <CardContent><ComplaintTimeline history={complaint.statusHistory} /></CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
