package com.mrperfectsolutions.care.dto.complaint;

import com.mrperfectsolutions.care.domain.enums.AttachmentType;
import com.mrperfectsolutions.care.domain.enums.ComplaintPriority;
import com.mrperfectsolutions.care.domain.enums.ComplaintStatus;
import com.mrperfectsolutions.care.domain.enums.ContactMethod;
import com.mrperfectsolutions.care.dto.appointment.AppointmentDtos.ServiceAppointmentDto;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class ComplaintDtos {
    private ComplaintDtos() {}

    public record CreateComplaintRequest(
            @NotBlank(message = "Customer name is required") @Size(max = 150) String contactName,
            @NotBlank(message = "Mobile number is required") @Size(max = 20) String contactMobile,
            @NotBlank(message = "Email is required") @Email String contactEmail,
            @NotBlank(message = "Service location is required") @Size(max = 150) String serviceLocation,
            @NotBlank(message = "Installation address is required") @Size(max = 500) String installationAddress,
            UUID productId,
            @Size(max = 150) String customProductCategory,
            @Size(max = 200) String customProductName,
            @Size(max = 120) String productModel,
            @Size(max = 150) String serialNumber,
            LocalDate purchaseDate,
            @Size(max = 120) String invoiceNumber,
            @Size(max = 60) String declaredWarrantyStatus,
            @NotBlank(message = "Complaint category is required") @Size(max = 80) String complaintCategory,
            @NotBlank(message = "Complaint title is required") @Size(max = 200) String title,
            @NotBlank(message = "Detailed description is required") @Size(max = 4000) String description,
            @NotNull(message = "Priority is required") ComplaintPriority priority,
            LocalDate preferredServiceDate,
            @NotNull(message = "Preferred contact method is required") ContactMethod preferredContactMethod,
            @Size(max = 120) String idempotencyKey
    ) {}

    public record AttachmentDto(
            UUID id,
            AttachmentType attachmentType,
            String fileName,
            String contentType,
            long fileSizeBytes,
            String downloadUrl,
            String uploadedByName,
            String uploadedByRole,
            Instant createdAt
    ) {}

    public record StatusHistoryDto(
            UUID id,
            ComplaintStatus previousStatus,
            ComplaintStatus newStatus,
            String changedByName,
            String changedByRole,
            String remarks,
            Instant createdAt
    ) {}

    public record MessageDto(
            UUID id,
            String senderName,
            String senderRole,
            String messageText,
            List<AttachmentDto> attachments,
            Instant createdAt
    ) {}

    public record InternalNoteDto(
            UUID id,
            String authorName,
            String authorRole,
            String noteText,
            boolean technicianVisible,
            Instant createdAt
    ) {}

    public record AssignedTechnicianBriefDto(
            UUID technicianId,
            String employeeCode,
            String fullName,
            String mobileNumber,
            String specialization
    ) {}

    public record ComplaintSummaryDto(
            UUID id,
            String ticketId,
            UUID customerId,
            String customerName,
            String customerMobile,
            String productName,
            String productCategory,
            String productModel,
            String complaintCategory,
            String title,
            ComplaintPriority priority,
            ComplaintStatus status,
            String serviceLocation,
            LocalDate preferredServiceDate,
            AssignedTechnicianBriefDto assignedTechnician,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record ComplaintDetailDto(
            UUID id,
            String ticketId,
            UUID customerId,
            String contactName,
            String contactMobile,
            String contactEmail,
            String serviceLocation,
            String installationAddress,
            UUID productId,
            String productName,
            String productCategory,
            String productModel,
            String serialNumber,
            LocalDate purchaseDate,
            String invoiceNumber,
            String declaredWarrantyStatus,
            String complaintCategory,
            String title,
            String description,
            ComplaintPriority priority,
            LocalDate preferredServiceDate,
            ContactMethod preferredContactMethod,
            ComplaintStatus status,
            AssignedTechnicianBriefDto assignedTechnician,
            String resolutionNotes,
            Instant resolvedAt,
            Instant closedAt,
            Instant slaDueAt,
            Instant createdAt,
            Instant updatedAt,
            List<AttachmentDto> attachments,
            List<StatusHistoryDto> statusHistory,
            List<MessageDto> messages,
            List<InternalNoteDto> internalNotes,
            List<ServiceAppointmentDto> appointments
    ) {}

    public record UpdateStatusRequest(
            @NotNull(message = "Target status is required") ComplaintStatus status,
            @Size(max = 2000) String remarks,
            @Size(max = 4000) String resolutionNotes
    ) {}

    public record AssignTechnicianRequest(
            @NotNull(message = "Technician is required") UUID technicianId,
            @Size(max = 1000) String notes
    ) {}

    public record ReplyRequest(
            @NotBlank(message = "Message text is required") @Size(max = 3000) String messageText
    ) {}

    public record InternalNoteRequest(
            @NotBlank(message = "Note text is required") @Size(max = 3000) String noteText,
            boolean technicianVisible
    ) {}

    public record CustomerDashboardDto(
            String customerName,
            long totalComplaints,
            long pendingComplaints,
            long inProgressComplaints,
            long resolvedComplaints,
            List<ComplaintSummaryDto> recentComplaints
    ) {}
}

