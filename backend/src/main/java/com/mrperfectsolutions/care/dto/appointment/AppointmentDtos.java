package com.mrperfectsolutions.care.dto.appointment;

import com.mrperfectsolutions.care.domain.enums.AppointmentStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public final class AppointmentDtos {
    private AppointmentDtos() {}

    public record ServiceAppointmentDto(
            UUID id,
            UUID complaintId,
            String ticketId,
            String customerName,
            String customerMobile,
            UUID technicianId,
            String technicianName,
            String technicianMobile,
            LocalDate serviceDate,
            String serviceTime,
            String serviceLocation,
            String serviceInstructions,
            AppointmentStatus status,
            String cancellationReason,
            Instant createdAt
    ) {}

    public record ScheduleAppointmentRequest(
            @NotNull(message = "Technician is required") UUID technicianId,
            @NotNull(message = "Service date is required") LocalDate serviceDate,
            @NotBlank(message = "Service time is required") @Size(max = 40) String serviceTime,
            @NotBlank(message = "Service location is required") @Size(max = 500) String serviceLocation,
            @Size(max = 1000) String serviceInstructions
    ) {}

    public record RescheduleAppointmentRequest(
            UUID technicianId,
            @NotNull(message = "Service date is required") LocalDate serviceDate,
            @NotBlank(message = "Service time is required") @Size(max = 40) String serviceTime,
            @Size(max = 500) String serviceLocation,
            @Size(max = 1000) String serviceInstructions,
            @Size(max = 500) String reason
    ) {}

    public record CancelAppointmentRequest(
            @NotBlank(message = "Cancellation reason is required") @Size(max = 500) String reason
    ) {}
}

