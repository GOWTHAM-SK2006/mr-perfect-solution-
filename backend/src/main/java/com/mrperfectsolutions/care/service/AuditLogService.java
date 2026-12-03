package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.AuditLog;
import com.mrperfectsolutions.care.domain.entity.User;
import com.mrperfectsolutions.care.dto.PagedResponse;
import com.mrperfectsolutions.care.dto.admin.AdminDtos.AuditLogDto;
import com.mrperfectsolutions.care.repository.AuditLogRepository;
import com.mrperfectsolutions.care.repository.UserRepository;
import com.mrperfectsolutions.care.security.UserPrincipal;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AuditLogService(AuditLogRepository auditLogRepository, UserRepository userRepository) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void log(UserPrincipal actor, String actionType, String entityType, String entityId, String details, String ipAddress) {
        AuditLog entry = new AuditLog();
        if (actor != null) {
            userRepository.findById(actor.getId()).ifPresent(entry::setActorUser);
            entry.setActorEmail(actor.getEmail());
            entry.setActorRole(actor.getRole().name());
        }
        entry.setActionType(actionType);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setDetails(details);
        entry.setIpAddress(ipAddress);
        auditLogRepository.save(entry);
    }

    @Transactional
    public void logUser(User actor, String actionType, String entityType, String entityId, String details, String ipAddress) {
        AuditLog entry = new AuditLog();
        if (actor != null) {
            entry.setActorUser(actor);
            entry.setActorEmail(actor.getEmail());
            entry.setActorRole(actor.getRole().getName().name());
        }
        entry.setActionType(actionType);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setDetails(details);
        entry.setIpAddress(ipAddress);
        auditLogRepository.save(entry);
    }

    @Transactional(readOnly = true)
    public PagedResponse<AuditLogDto> listAuditLogs(int page, int size) {
        return PagedResponse.from(
                auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, Math.min(size, 100)))
                        .map(a -> new AuditLogDto(
                                a.getId(),
                                a.getActorEmail(),
                                a.getActorRole(),
                                a.getActionType(),
                                a.getEntityType(),
                                a.getEntityId(),
                                a.getDetails(),
                                a.getIpAddress(),
                                a.getCreatedAt()
                        ))
        );
    }
}
