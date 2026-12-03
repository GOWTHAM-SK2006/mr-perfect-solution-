package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.*;
import com.mrperfectsolutions.care.domain.enums.AssignmentStatus;
import com.mrperfectsolutions.care.domain.enums.AttachmentType;
import com.mrperfectsolutions.care.domain.enums.ComplaintStatus;
import com.mrperfectsolutions.care.domain.enums.RoleName;
import com.mrperfectsolutions.care.dto.complaint.ComplaintDtos.AttachmentDto;
import com.mrperfectsolutions.care.dto.technician.TechnicianDtos.*;
import com.mrperfectsolutions.care.exception.BadRequestException;
import com.mrperfectsolutions.care.exception.ConflictException;
import com.mrperfectsolutions.care.exception.ForbiddenException;
import com.mrperfectsolutions.care.exception.ResourceNotFoundException;
import com.mrperfectsolutions.care.repository.*;
import com.mrperfectsolutions.care.security.UserPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class TechnicianService {

    private static final Set<ComplaintStatus> ACTIVE_STATUSES = Set.of(
            ComplaintStatus.ASSIGNED,
            ComplaintStatus.SCHEDULED,
            ComplaintStatus.IN_PROGRESS,
            ComplaintStatus.WAITING_FOR_CUSTOMER,
            ComplaintStatus.WAITING_FOR_PARTS
    );

    private final TechnicianRepository technicianRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final TechnicianAssignmentRepository assignmentRepository;
    private final ComplaintRepository complaintRepository;
    private final ComplaintStatusHistoryRepository statusHistoryRepository;
    private final ComplaintInternalNoteRepository internalNoteRepository;
    private final ComplaintAttachmentRepository attachmentRepository;
    private final StorageService storageService;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    public TechnicianService(
            TechnicianRepository technicianRepository,
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            TechnicianAssignmentRepository assignmentRepository,
            ComplaintRepository complaintRepository,
            ComplaintStatusHistoryRepository statusHistoryRepository,
            ComplaintInternalNoteRepository internalNoteRepository,
            ComplaintAttachmentRepository attachmentRepository,
            StorageService storageService,
            NotificationService notificationService,
            AuditLogService auditLogService
    ) {
        this.technicianRepository = technicianRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.assignmentRepository = assignmentRepository;
        this.complaintRepository = complaintRepository;
        this.statusHistoryRepository = statusHistoryRepository;
        this.internalNoteRepository = internalNoteRepository;
        this.attachmentRepository = attachmentRepository;
        this.storageService = storageService;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<TechnicianDto> listAllTechnicians() {
        return technicianRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toTechnicianDto)
                .toList();
    }

    @Transactional
    public TechnicianDto createTechnician(CreateTechnicianRequest req, UserPrincipal actor, String ip) {
        String email = req.email().trim().toLowerCase();
        String mobile = CredentialGuard.normalizeMobile(req.mobileNumber());
        String code = req.employeeCode().trim().toUpperCase();

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email already registered.");
        }
        if (userRepository.existsByMobileNumber(mobile)) {
            throw new ConflictException("Mobile number already registered.");
        }
        if (technicianRepository.existsByEmployeeCodeIgnoreCase(code)) {
            throw new ConflictException("Employee code already exists.");
        }

        Role techRole = roleRepository.findByName(RoleName.TECHNICIAN)
                .orElseThrow(() -> new IllegalStateException("TECHNICIAN role missing."));

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setMobileNumber(mobile);
        user.setPasswordHash(passwordEncoder.encode(req.initialPassword()));
        user.setRole(techRole);
        user.setActive(true);
        user.setMustChangePassword(false);
        User savedUser = userRepository.save(user);

        Technician tech = new Technician();
        tech.setUser(savedUser);
        tech.setEmployeeCode(code);
        tech.setSpecialization(req.specialization().trim());
        tech.setServiceZone(req.serviceZone() == null || req.serviceZone().isBlank() ? null : req.serviceZone().trim());
        tech.setAvailable(true);
        tech.setActive(true);
        Technician savedTech = technicianRepository.save(tech);

        auditLogService.log(actor, "CREATE_TECHNICIAN", "TECHNICIAN", savedTech.getId().toString(),
                "Created technician " + savedUser.getFullName() + " (" + code + ")", ip);
        return toTechnicianDto(savedTech);
    }

    @Transactional
    public TechnicianDto updateTechnician(UUID technicianId, UpdateTechnicianRequest req, UserPrincipal actor, String ip) {
        Technician tech = technicianRepository.findById(technicianId)
                .orElseThrow(() -> new ResourceNotFoundException("Technician not found."));
        User user = tech.getUser();
        String mobile = CredentialGuard.normalizeMobile(req.mobileNumber());
        if (!user.getMobileNumber().equals(mobile) && userRepository.existsByMobileNumber(mobile)) {
            throw new ConflictException("Mobile number already in use.");
        }

        user.setFullName(req.fullName().trim());
        user.setMobileNumber(mobile);
        user.setActive(req.active());
        userRepository.save(user);

        tech.setSpecialization(req.specialization().trim());
        tech.setServiceZone(req.serviceZone() == null || req.serviceZone().isBlank() ? null : req.serviceZone().trim());
        tech.setAvailable(req.available());
        tech.setActive(req.active());
        Technician saved = technicianRepository.save(tech);

        auditLogService.log(actor, "UPDATE_TECHNICIAN", "TECHNICIAN", saved.getId().toString(),
                "Updated technician " + user.getFullName() + " (active=" + req.active() + ")", ip);
        return toTechnicianDto(saved);
    }

    @Transactional(readOnly = true)
    public List<TechnicianAssignmentDto> getOwnAssignments(UUID userId) {
        Technician tech = requireTechnicianByUser(userId);
        return assignmentRepository.findByTechnicianIdOrderByAssignedAtDesc(tech.getId()).stream()
                .filter(TechnicianAssignment::isCurrent)
                .map(this::toAssignmentDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public TechnicianAssignment requireOwnedAssignment(UUID userId, UUID assignmentOrComplaintId) {
        Technician tech = requireTechnicianByUser(userId);
        return assignmentRepository.findByIdAndTechnicianId(assignmentOrComplaintId, tech.getId())
                .or(() -> assignmentRepository.findByComplaintIdAndTechnicianIdAndCurrentTrue(assignmentOrComplaintId, tech.getId()))
                .orElseThrow(() -> new ForbiddenException("You do not have access to this assignment."));
    }

    @Transactional
    public TechnicianAssignmentDto acceptAssignment(UUID userId, UUID assignmentId) {
        TechnicianAssignment assignment = requireOwnedAssignment(userId, assignmentId);
        if (assignment.getAcceptedAt() == null) {
            assignment.setAcceptedAt(Instant.now());
        }
        if (assignment.getAssignmentStatus() == AssignmentStatus.ASSIGNED) {
            assignment.setAssignmentStatus(AssignmentStatus.ACCEPTED);
        }
        TechnicianAssignment saved = assignmentRepository.save(assignment);

        Complaint c = saved.getComplaint();
        notificationService.notifyAllAdmins(
                c,
                "TECHNICIAN_ACCEPTED",
                "Technician Accepted Ticket " + c.getTicketId(),
                saved.getTechnician().getUser().getFullName() + " accepted job " + c.getTicketId() + ".",
                false
        );
        return toAssignmentDto(saved);
    }

    @Transactional
    public TechnicianAssignmentDto updateWorkStatus(UUID userId, UUID assignmentId, TechnicianStatusUpdateRequest req) {
        CredentialGuard.assertNoSurveillanceCredentials(req.serviceNotes(), req.repairDetails());
        TechnicianAssignment assignment = requireOwnedAssignment(userId, assignmentId);
        Complaint complaint = assignment.getComplaint();
        User actorUser = assignment.getTechnician().getUser();

        ComplaintStatus target = req.status();
        if (target != ComplaintStatus.IN_PROGRESS
                && target != ComplaintStatus.WAITING_FOR_PARTS
                && target != ComplaintStatus.WAITING_FOR_CUSTOMER
                && target != ComplaintStatus.RESOLVED) {
            throw new BadRequestException("Technicians may only update status to IN_PROGRESS, WAITING_FOR_PARTS, WAITING_FOR_CUSTOMER, or RESOLVED.");
        }

        if (target == ComplaintStatus.RESOLVED && (req.repairDetails() == null || req.repairDetails().isBlank())) {
            throw new BadRequestException("Repair details are required before marking work as resolved.");
        }

        ComplaintStatus prev = complaint.getStatus();
        complaint.setStatus(target);

        if (req.serviceNotes() != null && !req.serviceNotes().isBlank()) {
            assignment.setServiceNotes(req.serviceNotes().trim());
        }
        if (req.repairDetails() != null && !req.repairDetails().isBlank()) {
            assignment.setRepairDetails(req.repairDetails().trim());
            complaint.setResolutionNotes(req.repairDetails().trim());
        }

        if (target == ComplaintStatus.RESOLVED) {
            assignment.setAssignmentStatus(AssignmentStatus.COMPLETED);
            assignment.setCompletedAt(Instant.now());
            complaint.setResolvedAt(Instant.now());
        } else {
            assignment.setAssignmentStatus(AssignmentStatus.IN_PROGRESS);
            if (assignment.getAcceptedAt() == null) {
                assignment.setAcceptedAt(Instant.now());
            }
        }

        complaintRepository.save(complaint);
        TechnicianAssignment saved = assignmentRepository.save(assignment);

        ComplaintStatusHistory hist = new ComplaintStatusHistory();
        hist.setComplaint(complaint);
        hist.setPreviousStatus(prev);
        hist.setNewStatus(target);
        hist.setChangedByUser(actorUser);
        hist.setRemarks(req.repairDetails() != null && !req.repairDetails().isBlank()
                ? req.repairDetails().trim()
                : (req.serviceNotes() != null ? req.serviceNotes().trim() : "Updated by assigned technician"));
        statusHistoryRepository.save(hist);

        notificationService.notifyUser(
                complaint.getCustomer().getUser(),
                complaint,
                target == ComplaintStatus.RESOLVED ? "COMPLAINT_RESOLVED" : "STATUS_UPDATED",
                "Ticket " + complaint.getTicketId() + " Updated",
                "Technician updated status to " + target.name().replace('_', ' ') + ".",
                true
        );
        notificationService.broadcastTicketUpdate(complaint.getCustomer().getUser().getId(), complaint.getTicketId(), complaint.getId(), target.name());
        notificationService.notifyAllAdmins(
                complaint,
                "TECHNICIAN_STATUS_UPDATED",
                "Technician Updated " + complaint.getTicketId(),
                actorUser.getFullName() + " updated ticket " + complaint.getTicketId() + " to " + target.name() + ".",
                false
        );

        return toAssignmentDto(saved);
    }

    @Transactional
    public TechnicianAssignmentDto addServiceNote(UUID userId, UUID assignmentId, TechnicianNoteRequest req) {
        CredentialGuard.assertNoSurveillanceCredentials(req.noteText(), req.repairDetails());
        TechnicianAssignment assignment = requireOwnedAssignment(userId, assignmentId);
        Complaint complaint = assignment.getComplaint();
        User actorUser = assignment.getTechnician().getUser();

        assignment.setServiceNotes(req.noteText().trim());
        if (req.repairDetails() != null && !req.repairDetails().isBlank()) {
            assignment.setRepairDetails(req.repairDetails().trim());
        }
        TechnicianAssignment saved = assignmentRepository.save(assignment);

        ComplaintInternalNote note = new ComplaintInternalNote();
        note.setComplaint(complaint);
        note.setAuthorUser(actorUser);
        note.setNoteText(req.noteText().trim());
        note.setTechnicianVisible(true);
        internalNoteRepository.save(note);

        return toAssignmentDto(saved);
    }

    @Transactional
    public AttachmentDto uploadServicePhoto(UUID userId, UUID assignmentId, MultipartFile file) {
        TechnicianAssignment assignment = requireOwnedAssignment(userId, assignmentId);
        Complaint complaint = assignment.getComplaint();
        User actorUser = assignment.getTechnician().getUser();

        StorageService.StoredFileResult stored = storageService.storeAttachment(
                file, AttachmentType.SERVICE_PHOTO, "complaints/" + complaint.getTicketId()
        );
        ComplaintAttachment att = new ComplaintAttachment();
        att.setComplaint(complaint);
        att.setUploadedByUser(actorUser);
        att.setAttachmentType(AttachmentType.SERVICE_PHOTO);
        att.setFileName(stored.fileName());
        att.setContentType(stored.contentType());
        att.setFileSizeBytes(stored.sizeBytes());
        att.setStorageProvider(stored.provider());
        att.setCloudinaryPublicId(stored.publicId());
        att.setFileUrl(stored.url());
        att.setPrivate(true);
        ComplaintAttachment saved = attachmentRepository.save(att);

        notificationService.notifyAllAdmins(
                complaint,
                "SERVICE_PHOTO_UPLOADED",
                "Service Photo Added to " + complaint.getTicketId(),
                actorUser.getFullName() + " uploaded a service photo (" + saved.getFileName() + ").",
                false
        );

        return new AttachmentDto(
                saved.getId(),
                saved.getAttachmentType(),
                saved.getFileName(),
                saved.getContentType(),
                saved.getFileSizeBytes(),
                "/api/attachments/" + saved.getId() + "/download",
                actorUser.getFullName(),
                actorUser.getRole().getName().name(),
                saved.getCreatedAt()
        );
    }

    public Technician requireTechnicianByUser(UUID userId) {
        return technicianRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Technician profile not found."));
    }

    public TechnicianDto toTechnicianDto(Technician t) {
        long activeJobs = complaintRepository.countByAssignedTechnicianIdAndStatusIn(t.getId(), ACTIVE_STATUSES);
        long resolvedJobs = complaintRepository.countByAssignedTechnicianIdAndStatus(t.getId(), ComplaintStatus.RESOLVED)
                + complaintRepository.countByAssignedTechnicianIdAndStatus(t.getId(), ComplaintStatus.CLOSED);
        return new TechnicianDto(
                t.getId(),
                t.getUser().getId(),
                t.getEmployeeCode(),
                t.getUser().getFullName(),
                t.getUser().getEmail(),
                t.getUser().getMobileNumber(),
                t.getSpecialization(),
                t.getServiceZone(),
                t.isAvailable(),
                t.isActive(),
                activeJobs,
                resolvedJobs,
                t.getCreatedAt()
        );
    }

    public TechnicianAssignmentDto toAssignmentDto(TechnicianAssignment a) {
        Complaint c = a.getComplaint();
        return new TechnicianAssignmentDto(
                a.getId(),
                c.getId(),
                c.getTicketId(),
                c.getContactName(),
                c.getContactMobile(),
                c.getServiceLocation(),
                c.getInstallationAddress(),
                c.getProductNameSnapshot(),
                c.getProductModelSnapshot(),
                c.getComplaintCategory(),
                c.getTitle(),
                c.getPriority(),
                c.getStatus(),
                a.getAssignmentStatus(),
                c.getPreferredServiceDate(),
                a.getAssignedAt(),
                a.getAcceptedAt(),
                a.getCompletedAt(),
                a.getServiceNotes(),
                a.getRepairDetails()
        );
    }
}
