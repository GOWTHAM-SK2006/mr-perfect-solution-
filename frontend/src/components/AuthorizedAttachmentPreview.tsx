import React, { useEffect, useState } from 'react';
import { Download, Eye, FileText, Film, Image as ImageIcon } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime, formatFileSize, humanizeEnum } from '@/lib/utils';
import type { AttachmentDto } from '@/types/api';
import { Button } from './ui/Button';
import { Modal } from './ui/Feedback';

export const AuthorizedAttachmentPreview: React.FC<{ attachment: AttachmentDto }> = ({ attachment }) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const isImage = attachment.contentType.startsWith('image/');
  const isVideo = attachment.contentType.startsWith('video/');
  const isPdf = attachment.contentType === 'application/pdf';

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  const fetchBlob = async (): Promise<string> => {
    if (blobUrl) return blobUrl;
    setLoading(true);
    try {
      const res = await api.get<Blob>(attachment.downloadUrl, { responseType: 'blob' });
      const created = URL.createObjectURL(res.data);
      setBlobUrl(created);
      return created;
    } finally {
      setLoading(false);
    }
  };

  const handlePreview = async () => {
    await fetchBlob();
    setPreviewOpen(true);
  };

  const handleDownload = async () => {
    const url = await fetchBlob();
    const link = document.createElement('a');
    link.href = url;
    link.download = attachment.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-navy/10 text-brand-navy">
            {isImage ? <ImageIcon className="h-5 w-5" /> : isVideo ? <Film className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{attachment.fileName}</p>
            <p className="text-[11px] text-slate-500 truncate">
              {humanizeEnum(attachment.attachmentType)} · {formatFileSize(attachment.fileSizeBytes)} · {formatDateTime(attachment.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {(isImage || isVideo || isPdf) && (
            <Button type="button" variant="outline" size="sm" className="flex-1 sm:flex-initial min-h-[36px] rounded-lg" onClick={handlePreview} disabled={loading}>
              <Eye className="h-3.5 w-3.5" /> Preview
            </Button>
          )}
          <Button type="button" variant="secondary" size="sm" className="min-h-[36px] rounded-lg" onClick={handleDownload} disabled={loading} aria-label={`Download ${attachment.fileName}`}>
            <Download className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title={attachment.fileName} maxWidthClass="max-w-3xl">
        {blobUrl && isImage && (
          <img src={blobUrl} alt={attachment.fileName} className="max-h-[70vh] mx-auto rounded-lg object-contain" />
        )}
        {blobUrl && isVideo && (
          <video src={blobUrl} controls className="max-h-[70vh] w-full rounded-lg bg-black" />
        )}
        {blobUrl && isPdf && (
          <iframe src={blobUrl} title={attachment.fileName} className="h-[70vh] w-full rounded-lg border" />
        )}
      </Modal>
    </>
  );
};
