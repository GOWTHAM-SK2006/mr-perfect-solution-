package com.mrperfectsolutions.care.dto.technician;

import com.mrperfectsolutions.care.domain.enums.AssignmentStatus;
import com.mrperfectsolutions.care.domain.enums.ComplaintPriority;
import com.mrperfectsolutions.care.domain.enums.ComplaintStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public final class TechnicianDtos {
    private TechnicianDtos() {}

    public record TechnicianDto(
            UUID id,
            UUID userId,
            String employeeCode,
            String fullName,
            String email,
            String mobileNumber,
            String specialization,
            String serviceZone,
            boolean available,
            boolean active,
            long activeJobsCount,
            long completedJobsCount,
            Instant createdAt
    ) {}

    public record CreateTechnicianRequest(
            @NotBlank @Size(min = 2, max = 150) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Pattern(regexp = "^[0-9+\\-\\s]{10,18}$") String mobileNumber,
            @NotBlank @Size(min = 8, max = 100) String initialPassword,
            @NotBlank @Size(max = 40) String employeeCode,
            @NotBlank @Size(max = 255) String specialization,
            @Size(max = 150) String serviceZone
    ) {}

    public record UpdateTechnicianRequest(
            @NotBlank @Size(min = 2, max = 150) String fullName,
            @NotBlank @Pattern(regexp = "^[0-9+\\-\\s]{10,18}$") String mobileNumber,
            @NotBlank @Size(max = 255) String specialization,
            @Size(max = 150) String serviceZone,
            boolean available,
            boolean active
    ) {}

    public record TechnicianAssignmentDto(
            UUID assignmentId,
            UUID complaintId,
            String ticketId,
            String customerName,
            String customerMobile,
            String serviceLocation,
            String installationAddress,
            String productName,
            String productModel,
            String complaintCategory,
            String title,
            ComplaintPriority priority,
            ComplaintStatus complaintStatus,
            AssignmentStatus assignmentStatus,
            LocalDate preferredServiceDate,
            Instant assignedAt,
            Instant acceptedAt,
            Instant completedAt,
            String serviceNotes,
            String repairDetails
    ) {}

    public record TechnicianStatusUpdateRequest(
            @NotNull(message = "Status is required") ComplaintStatus status,
            @Size(max = 2000) String serviceNotes,
            @Size(max = 3000) String repairDetails
    ) {}

    public record TechnicianNoteRequest(
            @NotBlank(message = "Note is required") @Size(max = 2000) String noteText,
            @Size(max = 2000) String repairDetails
    ) {}
}

