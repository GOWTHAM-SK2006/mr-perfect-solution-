package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.Complaint;
import com.mrperfectsolutions.care.domain.entity.Technician;
import com.mrperfectsolutions.care.domain.enums.ComplaintStatus;
import com.mrperfectsolutions.care.dto.admin.AdminDtos.*;
import com.mrperfectsolutions.care.repository.ComplaintRepository;
import com.mrperfectsolutions.care.repository.CustomerRepository;
import com.mrperfectsolutions.care.repository.TechnicianRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;

@Service
public class AdminDashboardService {

    private static final Set<ComplaintStatus> OPEN_STATUSES = Set.of(
            ComplaintStatus.NEW,
            ComplaintStatus.UNDER_REVIEW,
            ComplaintStatus.ASSIGNED,
            ComplaintStatus.SCHEDULED,
            ComplaintStatus.IN_PROGRESS,
            ComplaintStatus.WAITING_FOR_CUSTOMER,
            ComplaintStatus.WAITING_FOR_PARTS
    );

    private static final Set<ComplaintStatus> PENDING_STATUSES = Set.of(
            ComplaintStatus.NEW,
            ComplaintStatus.UNDER_REVIEW,
            ComplaintStatus.WAITING_FOR_CUSTOMER,
            ComplaintStatus.WAITING_FOR_PARTS
    );

    private final CustomerRepository customerRepository;
    private final ComplaintRepository complaintRepository;
    private final TechnicianRepository technicianRepository;

    public AdminDashboardService(
            CustomerRepository customerRepository,
            ComplaintRepository complaintRepository,
            TechnicianRepository technicianRepository
    ) {
        this.customerRepository = customerRepository;
        this.complaintRepository = complaintRepository;
        this.technicianRepository = technicianRepository;
    }

    @Transactional(readOnly = true)
    public AdminDashboardDto getDashboardSummary() {
        long totalCustomers = customerRepository.count();
        long totalComplaints = complaintRepository.count();
        long newComplaints = complaintRepository.countByStatus(ComplaintStatus.NEW);
        long pendingComplaints = complaintRepository.countByStatusIn(PENDING_STATUSES);
        long underReview = complaintRepository.countByStatus(ComplaintStatus.UNDER_REVIEW);
        long assigned = complaintRepository.countByStatus(ComplaintStatus.ASSIGNED)
                + complaintRepository.countByStatus(ComplaintStatus.SCHEDULED);
        long inProgress = complaintRepository.countByStatus(ComplaintStatus.IN_PROGRESS);
        long resolved = complaintRepository.countByStatus(ComplaintStatus.RESOLVED);
        long closed = complaintRepository.countByStatus(ComplaintStatus.CLOSED);

        long slaBreached = complaintRepository.findByStatusInAndSlaDueAtBefore(OPEN_STATUSES, Instant.now()).size();

        double resolutionRate = totalComplaints == 0
                ? 0.0
                : Math.round(((resolved + closed) * 1000.0 / totalComplaints)) / 10.0;

        List<Complaint> all = complaintRepository.findAll();
        double avgHours = all.stream()
                .filter(c -> c.getResolvedAt() != null && c.getCreatedAt() != null)
                .mapToDouble(c -> Duration.between(c.getCreatedAt(), c.getResolvedAt()).toMinutes() / 60.0)
                .average()
                .orElse(0.0);
        avgHours = Math.round(avgHours * 10.0) / 10.0;

        Instant sixMonthsAgo = Instant.now().minus(180, ChronoUnit.DAYS);
        List<MonthlyCountDto> byMonth = complaintRepository.countByMonthSince(sixMonthsAgo).stream()
                .map(row -> new MonthlyCountDto(String.valueOf(row[0]), ((Number) row[1]).longValue()))
                .toList();

        List<LabelCountDto> byProduct = complaintRepository.countGroupedByProduct().stream()
                .limit(10)
                .map(row -> new LabelCountDto(String.valueOf(row[0]), ((Number) row[1]).longValue()))
                .toList();

        List<LabelCountDto> byCategory = complaintRepository.countGroupedByCategory().stream()
                .map(row -> new LabelCountDto(String.valueOf(row[0]), ((Number) row[1]).longValue()))
                .toList();

        List<LabelCountDto> byStatus = complaintRepository.countGroupedByStatus().stream()
                .map(row -> new LabelCountDto(String.valueOf(row[0]), ((Number) row[1]).longValue()))
                .toList();

        List<TechnicianPerformanceDto> techPerf = technicianRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::buildTechPerf)
                .toList();

        return new AdminDashboardDto(
                totalCustomers,
                totalComplaints,
                newComplaints,
                pendingComplaints,
                underReview,
                assigned,
                inProgress,
                resolved,
                closed,
                slaBreached,
                resolutionRate,
                avgHours,
                byMonth,
                byProduct,
                byCategory,
                byStatus,
                techPerf
        );
    }

    private TechnicianPerformanceDto buildTechPerf(Technician t) {
        List<Complaint> assigned = complaintRepository.findByAssignedTechnicianId(t.getId());
        long total = assigned.size();
        long resolved = assigned.stream()
                .filter(c -> c.getStatus() == ComplaintStatus.RESOLVED || c.getStatus() == ComplaintStatus.CLOSED)
                .count();
        long active = assigned.stream()
                .filter(c -> OPEN_STATUSES.contains(c.getStatus()))
                .count();
        return new TechnicianPerformanceDto(
                t.getId(),
                t.getUser().getFullName(),
                t.getEmployeeCode(),
                total,
                resolved,
                active
        );
    }
}
