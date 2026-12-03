package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.Complaint;
import com.mrperfectsolutions.care.domain.enums.ComplaintStatus;
import com.mrperfectsolutions.care.repository.ComplaintRepository;
import com.mrperfectsolutions.care.repository.NotificationRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Component
public class SlaMonitorScheduler {

    private static final List<ComplaintStatus> OPEN_STATUSES = List.of(
            ComplaintStatus.NEW,
            ComplaintStatus.UNDER_REVIEW,
            ComplaintStatus.ASSIGNED,
            ComplaintStatus.SCHEDULED,
            ComplaintStatus.IN_PROGRESS,
            ComplaintStatus.WAITING_FOR_CUSTOMER,
            ComplaintStatus.WAITING_FOR_PARTS
    );

    private final ComplaintRepository complaintRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;

    public SlaMonitorScheduler(
            ComplaintRepository complaintRepository,
            NotificationRepository notificationRepository,
            NotificationService notificationService
    ) {
        this.complaintRepository = complaintRepository;
        this.notificationRepository = notificationRepository;
        this.notificationService = notificationService;
    }

    @Scheduled(fixedDelay = 300_000L, initialDelay = 60_000L)
    @Transactional
    public void checkSlaBreaches() {
        List<Complaint> overdue = complaintRepository.findByStatusInAndSlaDueAtBefore(OPEN_STATUSES, Instant.now());
        for (Complaint c : overdue) {
            if (!notificationRepository.existsByRelatedComplaintIdAndEventType(c.getId(), "SLA_BREACHED")) {
                notificationService.notifyAllAdmins(
                        c,
                        "SLA_BREACHED",
                        "SLA Exceeded: " + c.getTicketId(),
                        "Complaint " + c.getTicketId() + " (" + c.getTitle() + ") has exceeded the configured response SLA.",
                        false
                );
            }
        }
    }
}
