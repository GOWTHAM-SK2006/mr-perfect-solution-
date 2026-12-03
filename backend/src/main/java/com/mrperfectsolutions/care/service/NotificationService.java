package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.Complaint;
import com.mrperfectsolutions.care.domain.entity.Notification;
import com.mrperfectsolutions.care.domain.entity.User;
import com.mrperfectsolutions.care.domain.enums.EmailStatus;
import com.mrperfectsolutions.care.domain.enums.RoleName;
import com.mrperfectsolutions.care.dto.PagedResponse;
import com.mrperfectsolutions.care.dto.admin.AdminDtos.NotificationDto;
import com.mrperfectsolutions.care.exception.ForbiddenException;
import com.mrperfectsolutions.care.exception.ResourceNotFoundException;
import com.mrperfectsolutions.care.repository.NotificationRepository;
import com.mrperfectsolutions.care.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository,
            EmailService emailService,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public Notification notifyUser(
            User recipient,
            Complaint complaint,
            String eventType,
            String title,
            String message,
            boolean attemptEmail
    ) {
        EmailService.EmailResult emailResult = new EmailService.EmailResult(EmailStatus.SKIPPED, null);
        if (attemptEmail) {
            String html = "<div style='font-family:Arial,sans-serif;max-width:600px;margin:auto'>"
                    + "<h2 style='color:#00486A'>MR. PERFECT CARE</h2>"
                    + "<h3>" + escapeHtml(title) + "</h3>"
                    + "<p>" + escapeHtml(message) + "</p>"
                    + (complaint != null ? "<p><strong>Ticket ID:</strong> " + escapeHtml(complaint.getTicketId()) + "</p>" : "")
                    + "<hr/><p style='font-size:12px;color:#64748b'>Mr. Perfect Solutions Customer Support</p></div>";
            emailResult = emailService.sendEmail(recipient.getEmail(), "[MR. PERFECT CARE] " + title, html);
        }

        Notification n = new Notification();
        n.setRecipientUser(recipient);
        n.setRelatedComplaint(complaint);
        n.setEventType(eventType);
        n.setTitle(title);
        n.setMessage(message);
        n.setChannel(emailResult.status() == EmailStatus.SENT ? "IN_APP_AND_EMAIL" : "IN_APP");
        n.setEmailStatus(emailResult.status());
        n.setEmailError(emailResult.error());
        Notification saved = notificationRepository.save(n);

        NotificationDto dto = toDto(saved);
        messagingTemplate.convertAndSendToUser(
                recipient.getId().toString(),
                "/queue/notifications",
                dto
        );
        return saved;
    }

    @Transactional
    public void notifyAllAdmins(
            Complaint complaint,
            String eventType,
            String title,
            String message,
            boolean attemptEmail
    ) {
        List<User> admins = userRepository.findByRoleNameAndActiveTrue(RoleName.ADMIN);
        for (User admin : admins) {
            notifyUser(admin, complaint, eventType, title, message, attemptEmail);
        }
        broadcastAdminEvent(eventType, complaint != null ? complaint.getTicketId() : null, complaint != null ? complaint.getId() : null, title);
    }

    public void broadcastAdminEvent(String eventType, String ticketId, UUID complaintId, String summary) {
        messagingTemplate.convertAndSend("/topic/admin/complaints", Map.of(
                "eventType", eventType,
                "ticketId", ticketId == null ? "" : ticketId,
                "complaintId", complaintId == null ? "" : complaintId.toString(),
                "summary", summary,
                "timestamp", Instant.now().toString()
        ));
    }

    public void broadcastTicketUpdate(UUID userId, String ticketId, UUID complaintId, String status) {
        if (userId == null) return;
        messagingTemplate.convertAndSendToUser(
                userId.toString(),
                "/queue/tickets",
                Map.of(
                        "ticketId", ticketId,
                        "complaintId", complaintId.toString(),
                        "status", status,
                        "timestamp", Instant.now().toString()
                )
        );
    }

    @Transactional(readOnly = true)
    public PagedResponse<NotificationDto> getUserNotifications(UUID userId, int page, int size) {
        return PagedResponse.from(
                notificationRepository.findByRecipientUserIdOrderByCreatedAtDesc(
                        userId, PageRequest.of(page, Math.min(size, 50))
                ).map(this::toDto)
        );
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(UUID userId) {
        return notificationRepository.countByRecipientUserIdAndReadFalse(userId);
    }

    @Transactional
    public void markAsRead(UUID notificationId, UUID userId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        if (!n.getRecipientUser().getId().equals(userId)) {
            throw new ForbiddenException("Cannot update another user's notification.");
        }
        if (!n.isRead()) {
            n.setRead(true);
            n.setReadAt(Instant.now());
            notificationRepository.save(n);
        }
    }

    @Transactional
    public int markAllRead(UUID userId) {
        return notificationRepository.markAllReadForUser(userId);
    }

    public NotificationDto toDto(Notification n) {
        return new NotificationDto(
                n.getId(),
                n.getRelatedComplaint() != null ? n.getRelatedComplaint().getId() : null,
                n.getEventType(),
                n.getTitle(),
                n.getMessage(),
                n.getChannel(),
                n.getEmailStatus().name(),
                n.getEmailError(),
                n.isRead(),
                n.getReadAt(),
                n.getCreatedAt()
        );
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
