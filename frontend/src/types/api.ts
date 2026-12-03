export type RoleName = 'CUSTOMER' | 'ADMIN' | 'TECHNICIAN';

export type ComplaintStatus =
  | 'NEW'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'WAITING_FOR_CUSTOMER'
  | 'WAITING_FOR_PARTS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REJECTED';

export type ComplaintPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type ContactMethod = 'PHONE' | 'EMAIL' | 'WHATSAPP_FUTURE';
export type ProductItemType = 'PRODUCT' | 'SERVICE';
export type WarrantyStatus = 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'NOT_APPLICABLE' | 'UNKNOWN';
export type AttachmentType = 'INVOICE' | 'PRODUCT_PHOTO' | 'VIDEO_EVIDENCE' | 'SERVICE_PHOTO' | 'MESSAGE_ATTACHMENT';
export type AssignmentStatus = 'ASSIGNED' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'REASSIGNED' | 'CANCELLED';
export type AppointmentStatus = 'SCHEDULED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED';

export interface ApiResponse<T> {
  success: boolean;
  code: string;
  message: string;
  data: T;
  timestamp: string;
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface UserSummary {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  role: RoleName;
  mustChangePassword: boolean;
  lastLoginAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresInSeconds: number;
  user: UserSummary;
}

export interface CustomerProfile {
  customerId: string;
  userId: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  alternatePhone?: string;
  createdAt: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  displayOrder: number;
  active: boolean;
}

export interface Product {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  modelNumber?: string;
  sku?: string;
  description?: string;
  itemType: ProductItemType;
  imageUrl?: string;
  defaultWarrantyMonths?: number | null;
  requiresSerialNumber: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AssignedTechnicianBrief {
  technicianId: string;
  employeeCode: string;
  fullName: string;
  mobileNumber: string;
  specialization: string;
}

export interface ComplaintSummary {
  id: string;
  ticketId: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  productName: string;
  productCategory: string;
  productModel?: string;
  complaintCategory: string;
  title: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  serviceLocation: string;
  preferredServiceDate?: string;
  assignedTechnician?: AssignedTechnicianBrief | null;
  createdAt: string;
  updatedAt: string;
}

export interface AttachmentDto {
  id: string;
  attachmentType: AttachmentType;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  downloadUrl: string;
  uploadedByName: string;
  uploadedByRole: string;
  createdAt: string;
}

export interface StatusHistoryDto {
  id: string;
  previousStatus?: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  changedByName: string;
  changedByRole: string;
  remarks?: string;
  createdAt: string;
}

export interface MessageDto {
  id: string;
  senderName: string;
  senderRole: string;
  messageText: string;
  attachments: AttachmentDto[];
  createdAt: string;
}

export interface InternalNoteDto {
  id: string;
  authorName: string;
  authorRole: string;
  noteText: string;
  technicianVisible: boolean;
  createdAt: string;
}

export interface ServiceAppointmentDto {
  id: string;
  complaintId: string;
  ticketId: string;
  customerName: string;
  customerMobile: string;
  technicianId: string;
  technicianName: string;
  technicianMobile: string;
  serviceDate: string;
  serviceTime: string;
  serviceLocation: string;
  serviceInstructions?: string;
  status: AppointmentStatus;
  cancellationReason?: string;
  createdAt: string;
}

export interface ComplaintDetail {
  id: string;
  ticketId: string;
  customerId: string;
  contactName: string;
  contactMobile: string;
  contactEmail: string;
  serviceLocation: string;
  installationAddress: string;
  productId?: string;
  productName: string;
  productCategory: string;
  productModel?: string;
  serialNumber?: string;
  purchaseDate?: string;
  invoiceNumber?: string;
  declaredWarrantyStatus?: string;
  complaintCategory: string;
  title: string;
  description: string;
  priority: ComplaintPriority;
  preferredServiceDate?: string;
  preferredContactMethod: ContactMethod;
  status: ComplaintStatus;
  assignedTechnician?: AssignedTechnicianBrief | null;
  resolutionNotes?: string;
  resolvedAt?: string;
  closedAt?: string;
  slaDueAt?: string;
  createdAt: string;
  updatedAt: string;
  attachments: AttachmentDto[];
  statusHistory: StatusHistoryDto[];
  messages: MessageDto[];
  internalNotes: InternalNoteDto[];
  appointments: ServiceAppointmentDto[];
}

export interface CustomerDashboardDto {
  customerName: string;
  totalComplaints: number;
  pendingComplaints: number;
  inProgressComplaints: number;
  resolvedComplaints: number;
  recentComplaints: ComplaintSummary[];
}

export interface AdminDashboardDto {
  totalCustomers: number;
  totalComplaints: number;
  newComplaints: number;
  pendingComplaints: number;
  underReviewComplaints: number;
  assignedComplaints: number;
  inProgressComplaints: number;
  resolvedComplaints: number;
  closedComplaints: number;
  slaBreachedCount: number;
  resolutionRatePercent: number;
  avgResolutionHours: number;
  complaintsByMonth: { month: string; count: number }[];
  complaintsByProduct: { label: string; count: number }[];
  complaintsByCategory: { label: string; count: number }[];
  complaintsByStatus: { label: string; count: number }[];
  technicianPerformance: {
    technicianId: string;
    technicianName: string;
    employeeCode: string;
    assignedJobs: number;
    resolvedJobs: number;
    activeJobs: number;
  }[];
}

export interface TechnicianDto {
  id: string;
  userId: string;
  employeeCode: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  specialization: string;
  serviceZone?: string;
  available: boolean;
  active: boolean;
  activeJobsCount: number;
  completedJobsCount: number;
  createdAt: string;
}

export interface TechnicianAssignmentDto {
  assignmentId: string;
  complaintId: string;
  ticketId: string;
  customerName: string;
  customerMobile: string;
  serviceLocation: string;
  installationAddress: string;
  productName: string;
  productModel?: string;
  complaintCategory: string;
  title: string;
  priority: ComplaintPriority;
  complaintStatus: ComplaintStatus;
  assignmentStatus: AssignmentStatus;
  preferredServiceDate?: string;
  assignedAt: string;
  acceptedAt?: string;
  completedAt?: string;
  serviceNotes?: string;
  repairDetails?: string;
}

export interface WarrantyRecordDto {
  id: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  productId: string;
  productName: string;
  productModel?: string;
  invoiceNumber?: string;
  serialNumber?: string;
  purchaseDate?: string;
  warrantyStartDate?: string;
  warrantyEndDate?: string;
  warrantyMonths?: number;
  warrantyStatus: WarrantyStatus;
  daysRemaining: number;
  notes?: string;
  createdAt: string;
}

export interface NotificationDto {
  id: string;
  relatedComplaintId?: string;
  eventType: string;
  title: string;
  message: string;
  channel: string;
  emailStatus: string;
  emailError?: string;
  read: boolean;
  readAt?: string;
  createdAt: string;
}

export interface SettingDto {
  id: string;
  settingKey: string;
  settingValue: string;
  category: string;
  description?: string;
  isPublic: boolean;
  updatedAt: string;
}

export interface AuditLogDto {
  id: string;
  actorEmail?: string;
  actorRole?: string;
  actionType: string;
  entityType: string;
  entityId?: string;
  details?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface CustomerSummaryDto {
  customerId: string;
  userId: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  city: string;
  state: string;
  pinCode: string;
  totalComplaints: number;
  createdAt: string;
}

export interface CustomerDetailDto {
  profile: CustomerProfile;
  purchasedProducts: {
    id: string;
    productId: string;
    productName: string;
    modelNumber?: string;
    categoryName: string;
    serialNumber?: string;
    invoiceNumber?: string;
    purchaseDate?: string;
    installationAddress?: string;
    notes?: string;
  }[];
  totalComplaints: number;
  activeComplaints: number;
  resolvedComplaints: number;
}

export interface ReportSummaryRowDto {
  groupKey: string;
  totalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  closedTickets: number;
}
