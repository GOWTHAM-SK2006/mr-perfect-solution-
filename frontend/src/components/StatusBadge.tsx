import React from 'react';
import type { ComplaintPriority, ComplaintStatus, WarrantyStatus } from '@/types/api';
import { cn, humanizeEnum, priorityColorClass, statusColorClass, warrantyColorClass } from '@/lib/utils';

export const StatusBadge: React.FC<{ status: ComplaintStatus }> = ({ status }) => (
  <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold', statusColorClass(status))}>
    {humanizeEnum(status)}
  </span>
);

export const PriorityBadge: React.FC<{ priority: ComplaintPriority }> = ({ priority }) => (
  <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold', priorityColorClass(priority))}>
    {priority}
  </span>
);

export const WarrantyBadge: React.FC<{ status: WarrantyStatus }> = ({ status }) => (
  <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold', warrantyColorClass(status))}>
    {humanizeEnum(status)}
  </span>
);
