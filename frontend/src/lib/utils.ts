import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { ComplaintPriority, ComplaintStatus, WarrantyStatus } from '@/types/api';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const COMPLAINT_CATEGORIES = [
  'Camera Not Working',
  'Camera Offline',
  'No Video Display',
  'Recording Issue',
  'Night Vision Issue',
  'Audio Issue',
  'Network Connectivity Issue',
  'NVR/DVR Issue',
  'PoE Switch Issue',
  'LAN Cable Issue',
  'Installation Issue',
  'Maintenance Request',
  'Warranty Service',
  'Other',
] as const;

export const ALL_COMPLAINT_STATUSES: ComplaintStatus[] = [
  'NEW',
  'UNDER_REVIEW',
  'ASSIGNED',
  'SCHEDULED',
  'IN_PROGRESS',
  'WAITING_FOR_CUSTOMER',
  'WAITING_FOR_PARTS',
  'RESOLVED',
  'CLOSED',
  'REJECTED',
];

export const BUSINESS_SERVICES = [
  { name: 'CCTV Camera Systems', desc: 'HD & IP surveillance installation, DVR/NVR setup, and ongoing maintenance.' },
  { name: 'WiFi Cameras', desc: 'Indoor, outdoor, and solar-powered wireless surveillance cameras.' },
  { name: 'IP Cameras', desc: 'High-resolution PoE networked bullet and dome cameras with audio.' },
  { name: 'Home Automation', desc: 'Smart lighting, curtains, gates, smart switches, and digital locks.' },
  { name: 'Alarm Monitoring Systems', desc: 'Wired/wireless intruder alarms and fire alarm safety systems.' },
  { name: 'Door Access Control', desc: 'Electronic door lock and access authorization systems for offices & homes.' },
  { name: 'Biometric Systems', desc: 'Fingerprint and facial recognition attendance and security access.' },
  { name: 'EPABX Systems', desc: 'Enterprise intercom, IP-PBX, and IP phone communication networks.' },
  { name: 'Video Door Phone Systems', desc: 'HD visitor verification and two-way entry communication.' },
  { name: 'Solar Panel Systems', desc: 'Residential and commercial solar energy installation & support.' },
  { name: 'Networking Solutions', desc: 'PoE switches, structured LAN cabling, and enterprise network setup.' },
];

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function statusColorClass(status: ComplaintStatus): string {
  switch (status) {
    case 'NEW':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'UNDER_REVIEW':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'ASSIGNED':
    case 'SCHEDULED':
      return 'bg-violet-100 text-violet-800 border-violet-200';
    case 'IN_PROGRESS':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'WAITING_FOR_CUSTOMER':
    case 'WAITING_FOR_PARTS':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'RESOLVED':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'CLOSED':
      return 'bg-slate-200 text-slate-800 border-slate-300';
    case 'REJECTED':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function priorityColorClass(priority: ComplaintPriority): string {
  switch (priority) {
    case 'URGENT':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    case 'HIGH':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'MEDIUM':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'LOW':
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function warrantyColorClass(status: WarrantyStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'EXPIRING_SOON':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'EXPIRED':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function humanizeEnum(val?: string | null): string {
  if (!val) return '—';
  return val.replace(/_/g, ' ');
}
