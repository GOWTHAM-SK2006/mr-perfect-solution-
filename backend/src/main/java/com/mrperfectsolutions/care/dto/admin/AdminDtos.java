package com.mrperfectsolutions.care.dto.admin;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class AdminDtos {
    private AdminDtos() {}

    public record MonthlyCountDto(String month, long count) {}
    public record LabelCountDto(String label, long count) {}

    public record TechnicianPerformanceDto(
            UUID technicianId,
            String technicianName,
            String employeeCode,
            long assignedJobs,
            long resolvedJobs,
            long activeJobs
    ) {}

    public record AdminDashboardDto(
            long totalCustomers,
            long totalComplaints,
            long newComplaints,
            long pendingComplaints,
            long underReviewComplaints,
            long assignedComplaints,
            long inProgressComplaints,
            long resolvedComplaints,
            long closedComplaints,
            long slaBreachedCount,
            double resolutionRatePercent,
            double avgResolutionHours,
            List<MonthlyCountDto> complaintsByMonth,
            List<LabelCountDto> complaintsByProduct,
            List<LabelCountDto> complaintsByCategory,
            List<LabelCountDto> complaintsByStatus,
            List<TechnicianPerformanceDto> technicianPerformance
    ) {}

    public record SettingDto(
            UUID id,
            String settingKey,
            String settingValue,
            String category,
            String description,
            boolean isPublic,
            Instant updatedAt
    ) {}

    public record UpdateSettingsRequest(
            Map<String, String> settings
    ) {}

    public record AuditLogDto(
            UUID id,
            String actorEmail,
            String actorRole,
            String actionType,
            String entityType,
            String entityId,
            String details,
            String ipAddress,
            Instant createdAt
    ) {}

    public record NotificationDto(
            UUID id,
            UUID relatedComplaintId,
            String eventType,
            String title,
            String message,
            String channel,
            String emailStatus,
            String emailError,
            boolean read,
            Instant readAt,
            Instant createdAt
    ) {}

    public record ReportSummaryRowDto(
            String groupKey,
            long totalTickets,
            long openTickets,
            long resolvedTickets,
            long closedTickets
    ) {}
}

