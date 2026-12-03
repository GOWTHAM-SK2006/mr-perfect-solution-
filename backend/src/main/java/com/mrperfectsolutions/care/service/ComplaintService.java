package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.config.AppProperties;
import com.mrperfectsolutions.care.domain.entity.*;
import com.mrperfectsolutions.care.domain.enums.*;
import com.mrperfectsolutions.care.dto.PagedResponse;
import com.mrperfectsolutions.care.dto.appointment.AppointmentDtos.ServiceAppointmentDto;
import com.mrperfectsolutions.care.dto.complaint.ComplaintDtos.*;
import com.mrperfectsolutions.care.exception.BadRequestException;
import com.mrperfectsolutions.care.exception.ForbiddenException;
import com.mrperfectsolutions.care.exception.ResourceNotFoundException;
import com.mrperfectsolutions.care.repository.*;
import com.mrperfectsolutions.care.security.RateLimitService;
import com.mrperfectsolutions.care.security.UserPrincipal;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class ComplaintService {

    private static final Set<ComplaintStatus> CUSTOMER_PENDING = Set.of(
            ComplaintStatus.NEW, ComplaintStatus.UNDER_REVIEW, ComplaintStatus.WAITING_FOR_CUSTOMER, ComplaintStatus.WAITING_FOR_PARTS
    );
    private static final Set<ComplaintStatus> CUSTOMER_IN_PROGRESS = Set.of(
            ComplaintStatus.ASSIGNED, ComplaintStatus.SCHEDULED, ComplaintStatus.IN_PROGRESS
    );
    private static final Set<ComplaintStatus> CUSTOMER_RESOLVED = Set.of(
            ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED
    );

    private final ComplaintRepository complaintRepository;
    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;
    private final CustomerProductRepository customerProductRepository;
    private final TechnicianRepository technicianRepository;
    private final UserRepository userRepository;
    private final ComplaintAttachmentRepository attachmentRepository;
    private final ComplaintStatusHistoryRepository statusHistoryRepository;
    private final ComplaintMessageRepository messageRepository;
    private final ComplaintInternalNoteRepository internalNoteRepository;
    private final TechnicianAssignmentRepository assignmentRepository;
    private final ServiceAppointmentRepository appointmentRepository;
    private final TicketNumberService ticketNumberService;
    private final StorageService storageService;
    private final NotificationService notificationService;
    private final SettingsService settingsService;
    private final AuditLogService auditLogService;
    private final RateLimitService rateLimitService;
    private final AppProperties appProperties;
    private final AppointmentService appointmentService;

    public ComplaintService(
            ComplaintRepository complaintRepository,
            CustomerRepository customerRepository,
            ProductRepository productRepository,
            CustomerProductRepository customerProductRepository,
            TechnicianRepository technicianRepository,
            UserRepository userRepository,
            ComplaintAttachmentRepository attachmentRepository,
            ComplaintStatusHistoryRepository statusHistoryRepository,
            ComplaintMessageRepository messageRepository,
            ComplaintInternalNoteRepository internalNoteRepository,
            TechnicianAssignmentRepository assignmentRepository,
            ServiceAppointmentRepository appointmentRepository,
            TicketNumberService ticketNumberService,
            StorageService storageService,
            NotificationService notificationService,
            SettingsService settingsService,
            AuditLogService auditLogService,
            RateLimitService rateLimitService,
            AppProperties appProperties,
            AppointmentService appointmentService
    ) {
        this.complaintRepository = complaintRepository;
        this.customerRepository = customerRepository;
        this.productRepository = productRepository;
        this.customerProductRepository = customerProductRepository;
        this.technicianRepository = technicianRepository;
        this.userRepository = userRepository;
        this.attachmentRepository = attachmentRepository;
        this.statusHistoryRepository = statusHistoryRepository;
        this.messageRepository = messageRepository;
        this.internalNoteRepository = internalNoteRepository;
        this.assignmentRepository = assignmentRepository;
        this.appointmentRepository = appointmentRepository;
        this.ticketNumberService = ticketNumberService;
        this.storageService = storageService;
        this.notificationService = notificationService;
        this.settingsService = settingsService;
        this.auditLogService = auditLogService;
        this.rateLimitService = rateLimitService;
        this.appProperties = appProperties;
        this.appointmentService = appointmentService;
    }

    @Transactional(readOnly = true)
    public CustomerDashboardDto getCustomerDashboard(UUID userId) {
        Customer customer = customerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found."));
        long total = complaintRepository.countByCustomerId(customer.getId());
        long pending = complaintRepository.countByCustomerIdAndStatusIn(customer.getId(), CUSTOMER_PENDING);
        long inProgress = complaintRepository.countByCustomerIdAndStatusIn(customer.getId(), CUSTOMER_IN_PROGRESS);
        long resolved = complaintRepository.countByCustomerIdAndStatusIn(customer.getId(), CUSTOMER_RESOLVED);
        List<ComplaintSummaryDto> recent = complaintRepository
                .findByCustomerIdOrderByCreatedAtDesc(customer.getId(), PageRequest.of(0, 5))
                .stream()
                .map(this::toSummaryDto)
                .toList();

        return new CustomerDashboardDto(customer.getUser().getFullName(), total, pending, inProgress, resolved, recent);
    }

    @Transactional
    public ComplaintDetailDto createComplaint(
            UUID userId,
            CreateComplaintRequest req,
            List<MultipartFile> invoices,
            List<MultipartFile> photos,
            List<MultipartFile> videos,
            String ipAddress
    ) {
        rateLimitService.checkLimit(
                "complaint:" + userId,
                appProperties.getRateLimit().getComplaintMaxPerMinute(),
                "You are submitting requests too quickly. Please wait a minute before submitting again."
        );

        if (StringUtils.hasText(req.idempotencyKey())) {
            Optional<Complaint> existing = complaintRepository.findByIdempotencyKey(req.idempotencyKey().trim());
            if (existing.isPresent()) {
                return buildDetailDto(existing.get(), false, false);
            }
        }

        CredentialGuard.assertNoSurveillanceCredentials(req.title(), req.description());

        Customer customer = customerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found."));
        User customerUser = customer.getUser();

        Product product = null;
        String prodName;
        String prodCat;
        String prodModel;

        if (req.productId() != null) {
            product = productRepository.findById(req.productId())
                    .orElseThrow(() -> new BadRequestException("Selected product does not exist."));
            if (!product.isActive()) {
                throw new BadRequestException("Selected product is no longer active.");
            }
            prodName = product.getName();
            prodCat = product.getCategory().getName();
            prodModel = StringUtils.hasText(req.productModel()) ? req.productModel().trim() : product.getModelNumber();
        } else {
            if (!StringUtils.hasText(req.customProductName()) || !StringUtils.hasText(req.customProductCategory())) {
                throw new BadRequestException("Please select a product or provide product category and name.");
            }
            prodName = req.customProductName().trim();
            prodCat = req.customProductCategory().trim();
            prodModel = trimOrNull(req.productModel());
        }

        Complaint c = new Complaint();
        c.setTicketId(ticketNumberService.generateNextTicketId());
        c.setCustomer(customer);
        c.setProduct(product);
        c.setProductNameSnapshot(prodName);
        c.setProductCategorySnapshot(prodCat);
        c.setProductModelSnapshot(prodModel);
        c.setSerialNumber(trimOrNull(req.serialNumber()));
        c.setPurchaseDate(req.purchaseDate());
        c.setInvoiceNumber(trimOrNull(req.invoiceNumber()));
        c.setDeclaredWarrantyStatus(trimOrNull(req.declaredWarrantyStatus()));
        c.setContactName(req.contactName().trim());
        c.setContactMobile(CredentialGuard.normalizeMobile(req.contactMobile()));
        c.setContactEmail(req.contactEmail().trim().toLowerCase());
        c.setServiceLocation(req.serviceLocation().trim());
        c.setInstallationAddress(req.installationAddress().trim());
        c.setComplaintCategory(req.complaintCategory().trim());
        c.setTitle(req.title().trim());
        c.setDescription(req.description().trim());
        c.setPriority(req.priority());
        c.setPreferredServiceDate(req.preferredServiceDate());
        c.setPreferredContactMethod(req.preferredContactMethod());
        c.setStatus(ComplaintStatus.NEW);
        c.setSlaDueAt(Instant.now().plus(settingsService.getSlaPendingHours(), ChronoUnit.HOURS));
        c.setIdempotencyKey(trimOrNull(req.idempotencyKey()));

        if (product != null && (StringUtils.hasText(req.serialNumber()) || StringUtils.hasText(req.invoiceNumber()) || req.purchaseDate() != null)) {
            CustomerProduct cp = new CustomerProduct();
            cp.setCustomer(customer);
            cp.setProduct(product);
            cp.setSerialNumber(trimOrNull(req.serialNumber()));
            cp.setInvoiceNumber(trimOrNull(req.invoiceNumber()));
            cp.setPurchaseDate(req.purchaseDate());
            cp.setInstallationAddress(req.installationAddress().trim());
            c.setCustomerProduct(customerProductRepository.save(cp));
        }

        Complaint saved = complaintRepository.save(c);

        ComplaintStatusHistory hist = new ComplaintStatusHistory();
        hist.setComplaint(saved);
        hist.setPreviousStatus(null);
        hist.setNewStatus(ComplaintStatus.NEW);
        hist.setChangedByUser(customerUser);
        hist.setRemarks("Complaint submitted by customer (" + req.complaintCategory().trim() + ")");
        statusHistoryRepository.save(hist);

        saveAttachmentGroup(saved, customerUser, null, invoices, AttachmentType.INVOICE);
        saveAttachmentGroup(saved, customerUser, null, photos, AttachmentType.PRODUCT_PHOTO);
        saveAttachmentGroup(saved, customerUser, null, videos, AttachmentType.VIDEO_EVIDENCE);

        notificationService.notifyUser(
                customerUser,
                saved,
                "COMPLAINT_REGISTERED",
                "Complaint Registered: " + saved.getTicketId(),
                "Your support ticket " + saved.getTicketId() + " for " + saved.getProductNameSnapshot() + " has been registered.",
                true
        );

        notificationService.notifyAllAdmins(
                saved,
                "NEW_COMPLAINT",
                "New Complaint " + saved.getTicketId(),
                "Customer " + saved.getContactName() + " submitted " + saved.getTicketId() + " (" + saved.getComplaintCategory() + " - " + saved.getPriority() + ").",
                true
        );

        auditLogService.logUser(customerUser, "CREATE_COMPLAINT", "COMPLAINT", saved.getId().toString(),
                "Submitted ticket " + saved.getTicketId() + " from IP " + ipAddress, ipAddress);

        return buildDetailDto(saved, false, false);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ComplaintSummaryDto> getCustomerComplaints(UUID userId, int page, int size) {
        Customer customer = customerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found."));
        Page<Complaint> p = complaintRepository.findByCustomerIdOrderByCreatedAtDesc(
                customer.getId(), PageRequest.of(page, Math.min(size, 50))
        );
        return PagedResponse.from(p.map(this::toSummaryDto));
    }

    @Transactional(readOnly = true)
    public ComplaintDetailDto getCustomerComplaintDetail(UUID userId, UUID complaintId) {
        Complaint c = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint ticket not found."));
        if (!c.getCustomer().getUser().getId().equals(userId)) {
            throw new ForbiddenException("You do not have permission to view this complaint.");
        }
        return buildDetailDto(c, false, false);
    }

    @Transactional
    public MessageDto addCustomerMessage(UUID userId, UUID complaintId, String messageText, List<MultipartFile> files) {
        if (!StringUtils.hasText(messageText)) {
            throw new BadRequestException("Message text is required.");
        }
        CredentialGuard.assertNoSurveillanceCredentials(messageText);
        Complaint c = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint ticket not found."));
        if (!c.getCustomer().getUser().getId().equals(userId)) {
            throw new ForbiddenException("You cannot post messages on another customer's complaint.");
        }
        User sender = c.getCustomer().getUser();
        ComplaintMessage msg = createMessage(c, sender, messageText.trim(), files);

        notificationService.notifyAllAdmins(
                c,
                "CUSTOMER_REPLIED",
                "Customer Reply on " + c.getTicketId(),
                sender.getFullName() + " replied on ticket " + c.getTicketId() + ".",
                false
        );
        return toMessageDto(msg, attachmentRepository.findByComplaintIdOrderByCreatedAtAsc(c.getId()));
    }

    @Transactional(readOnly = true)
    public PagedResponse<ComplaintSummaryDto> searchAdminComplaints(
            String search,
            ComplaintStatus status,
            ComplaintPriority priority,
            UUID productId,
            LocalDate fromDate,
            LocalDate toDate,
            int page,
            int size
    ) {
        Specification<Complaint> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (StringUtils.hasText(search)) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("ticketId")), pattern),
                        cb.like(cb.lower(root.get("contactName")), pattern),
                        cb.like(cb.lower(root.get("contactMobile")), pattern),
                        cb.like(cb.lower(root.get("customer").get("user").get("fullName")), pattern),
                        cb.like(cb.lower(root.get("customer").get("user").get("mobileNumber")), pattern),
                        cb.like(cb.lower(root.get("title")), pattern)
                ));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
            }
            if (productId != null) {
                predicates.add(cb.equal(root.get("product").get("id"), productId));
            }
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), fromDate.atStartOfDay(ZoneOffset.UTC).toInstant()));
            }
            if (toDate != null) {
                predicates.add(cb.lessThan(root.get("createdAt"), toDate.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant()));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
        Page<Complaint> result = complaintRepository.findAll(
                spec, PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "createdAt"))
        );
        return PagedResponse.from(result.map(this::toSummaryDto));
    }

    @Transactional(readOnly = true)
    public ComplaintDetailDto getAdminComplaintDetail(UUID complaintId) {
        Complaint c = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        return buildDetailDto(c, true, false);
    }

    @Transactional(readOnly = true)
    public ComplaintDetailDto getTechnicianComplaintDetail(UUID techUserId, UUID complaintId) {
        Technician tech = technicianRepository.findByUserId(techUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Technician profile not found."));
        Complaint c = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        if (c.getAssignedTechnician() == null || !c.getAssignedTechnician().getId().equals(tech.getId())) {
            throw new ForbiddenException("This complaint is not assigned to you.");
        }
        return buildDetailDto(c, true, true);
    }

    @Transactional
    public ComplaintDetailDto updateStatusByAdmin(UUID complaintId, UpdateStatusRequest req, UserPrincipal actor, String ip) {
        CredentialGuard.assertNoSurveillanceCredentials(req.remarks(), req.resolutionNotes());
        Complaint c = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        User adminUser = userRepository.findById(actor.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));

        ComplaintStatus target = req.status();
        if (target == ComplaintStatus.RESOLVED) {
            String effectiveResolution = StringUtils.hasText(req.resolutionNotes()) ? req.resolutionNotes().trim() : c.getResolutionNotes();
            if (!StringUtils.hasText(effectiveResolution)) {
                throw new BadRequestException("Resolution details must be entered before marking a complaint as RESOLVED.");
            }
            c.setResolutionNotes(effectiveResolution);
            c.setResolvedAt(Instant.now());
        } else if (StringUtils.hasText(req.resolutionNotes())) {
            c.setResolutionNotes(req.resolutionNotes().trim());
        }

        if (target == ComplaintStatus.CLOSED) {
            if (c.getResolvedAt() == null) {
                c.setResolvedAt(Instant.now());
            }
            c.setClosedAt(Instant.now());
        }

        ComplaintStatus previous = c.getStatus();
        c.setStatus(target);
        Complaint saved = complaintRepository.save(c);

        ComplaintStatusHistory hist = new ComplaintStatusHistory();
        hist.setComplaint(saved);
        hist.setPreviousStatus(previous);
        hist.setNewStatus(target);
        hist.setChangedByUser(adminUser);
        hist.setRemarks(StringUtils.hasText(req.remarks()) ? req.remarks().trim() : "Status updated to " + target.name());
        statusHistoryRepository.save(hist);

        notificationService.notifyUser(
                saved.getCustomer().getUser(),
                saved,
                target == ComplaintStatus.RESOLVED ? "COMPLAINT_RESOLVED" : "STATUS_UPDATED",
                "Ticket " + saved.getTicketId() + " Status: " + target.name().replace('_', ' '),
                "Your complaint " + saved.getTicketId() + " status has changed from " + previous.name() + " to " + target.name() + ".",
                true
        );
        notificationService.broadcastTicketUpdate(saved.getCustomer().getUser().getId(), saved.getTicketId(), saved.getId(), target.name());
        notificationService.broadcastAdminEvent("STATUS_UPDATED", saved.getTicketId(), saved.getId(), "Updated to " + target.name());
        auditLogService.log(actor, "UPDATE_COMPLAINT_STATUS", "COMPLAINT", saved.getId().toString(),
                saved.getTicketId() + ": " + previous + " -> " + target, ip);

        return buildDetailDto(saved, true, false);
    }

    @Transactional
    public ComplaintDetailDto assignTechnician(UUID complaintId, AssignTechnicianRequest req, UserPrincipal actor, String ip) {
        CredentialGuard.assertNoSurveillanceCredentials(req.notes());
        Complaint c = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        Technician tech = technicianRepository.findById(req.technicianId())
                .orElseThrow(() -> new ResourceNotFoundException("Technician not found."));
        if (!tech.isActive()) {
            throw new BadRequestException("Cannot assign a deactivated technician.");
        }
        User adminUser = userRepository.findById(actor.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));

        assignmentRepository.findByComplaintIdAndCurrentTrue(c.getId()).ifPresent(prev -> {
            prev.setCurrent(false);
            prev.setAssignmentStatus(AssignmentStatus.REASSIGNED);
            assignmentRepository.save(prev);
        });

        TechnicianAssignment newAssign = new TechnicianAssignment();
        newAssign.setComplaint(c);
        newAssign.setTechnician(tech);
        newAssign.setAssignedByUser(adminUser);
        newAssign.setAssignmentStatus(AssignmentStatus.ASSIGNED);
        newAssign.setServiceNotes(trimOrNull(req.notes()));
        newAssign.setCurrent(true);
        assignmentRepository.save(newAssign);

        ComplaintStatus previous = c.getStatus();
        c.setAssignedTechnician(tech);
        if (previous == ComplaintStatus.NEW || previous == ComplaintStatus.UNDER_REVIEW) {
            c.setStatus(ComplaintStatus.ASSIGNED);
        }
        Complaint saved = complaintRepository.save(c);

        ComplaintStatusHistory hist = new ComplaintStatusHistory();
        hist.setComplaint(saved);
        hist.setPreviousStatus(previous);
        hist.setNewStatus(saved.getStatus());
        hist.setChangedByUser(adminUser);
        hist.setRemarks("Assigned to technician " + tech.getUser().getFullName() + " (" + tech.getEmployeeCode() + ")"
                + (StringUtils.hasText(req.notes()) ? " — " + req.notes().trim() : ""));
        statusHistoryRepository.save(hist);

        notificationService.notifyUser(
                saved.getCustomer().getUser(),
                saved,
                "TECHNICIAN_ASSIGNED",
                "Technician Assigned to " + saved.getTicketId(),
                tech.getUser().getFullName() + " (" + tech.getUser().getMobileNumber() + ") has been assigned to your complaint.",
                true
        );
        notificationService.notifyUser(
                tech.getUser(),
                saved,
                "JOB_ASSIGNED",
                "New Service Job Assigned: " + saved.getTicketId(),
                "Assigned ticket " + saved.getTicketId() + " (" + saved.getProductNameSnapshot() + ") at " + saved.getServiceLocation() + ".",
                true
        );
        notificationService.broadcastTicketUpdate(saved.getCustomer().getUser().getId(), saved.getTicketId(), saved.getId(), saved.getStatus().name());
        notificationService.broadcastAdminEvent("TECHNICIAN_ASSIGNED", saved.getTicketId(), saved.getId(), "Assigned to " + tech.getUser().getFullName());

        auditLogService.log(actor, "ASSIGN_TECHNICIAN", "COMPLAINT", saved.getId().toString(),
                saved.getTicketId() + " assigned to " + tech.getEmployeeCode(), ip);
        return buildDetailDto(saved, true, false);
    }

    @Transactional
    public MessageDto addAdminReply(UUID complaintId, String messageText, List<MultipartFile> files, UserPrincipal actor) {
        if (!StringUtils.hasText(messageText)) {
            throw new BadRequestException("Message text is required.");
        }
        CredentialGuard.assertNoSurveillanceCredentials(messageText);
        Complaint c = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        User adminUser = userRepository.findById(actor.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));

        ComplaintMessage msg = createMessage(c, adminUser, messageText.trim(), files);

        notificationService.notifyUser(
                c.getCustomer().getUser(),
                c,
                "ADMIN_REPLIED",
                "Support Reply on " + c.getTicketId(),
                "Mr. Perfect Solutions support replied on ticket " + c.getTicketId() + ": " + truncate(messageText.trim(), 140),
                true
        );
        notificationService.broadcastTicketUpdate(c.getCustomer().getUser().getId(), c.getTicketId(), c.getId(), c.getStatus().name());
        auditLogService.log(actor, "ADMIN_REPLY", "COMPLAINT", c.getId().toString(), "Replied on " + c.getTicketId(), "internal");
        return toMessageDto(msg, attachmentRepository.findByComplaintIdOrderByCreatedAtAsc(c.getId()));
    }

    @Transactional
    public InternalNoteDto addInternalNote(UUID complaintId, InternalNoteRequest req, UserPrincipal actor) {
        CredentialGuard.assertNoSurveillanceCredentials(req.noteText());
        Complaint c = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        User adminUser = userRepository.findById(actor.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));

        ComplaintInternalNote note = new ComplaintInternalNote();
        note.setComplaint(c);
        note.setAuthorUser(adminUser);
        note.setNoteText(req.noteText().trim());
        note.setTechnicianVisible(req.technicianVisible());
        ComplaintInternalNote saved = internalNoteRepository.save(note);
        return toInternalNoteDto(saved);
    }

    @Transactional(readOnly = true)
    public ComplaintAttachment getAuthorizedAttachment(UUID attachmentId, UserPrincipal principal) {
        ComplaintAttachment att = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found."));
        Complaint c = att.getComplaint();

        boolean authorized = switch (principal.getRole()) {
            case ADMIN -> true;
            case CUSTOMER -> c.getCustomer().getUser().getId().equals(principal.getId());
            case TECHNICIAN -> c.getAssignedTechnician() != null
                    && c.getAssignedTechnician().getUser().getId().equals(principal.getId());
        };
        if (!authorized) {
            throw new ForbiddenException("You are not authorized to access this attachment.");
        }
        return att;
    }

    private ComplaintMessage createMessage(Complaint c, User sender, String text, List<MultipartFile> files) {
        ComplaintMessage msg = new ComplaintMessage();
        msg.setComplaint(c);
        msg.setSenderUser(sender);
        msg.setSenderRole(sender.getRole().getName().name());
        msg.setMessageText(text);
        ComplaintMessage saved = messageRepository.save(msg);
        saveAttachmentGroup(c, sender, saved, files, AttachmentType.MESSAGE_ATTACHMENT);
        return saved;
    }

    private void saveAttachmentGroup(
            Complaint complaint,
            User uploader,
            ComplaintMessage message,
            List<MultipartFile> files,
            AttachmentType type
    ) {
        if (files == null || files.isEmpty()) return;
        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) continue;
            StorageService.StoredFileResult stored = storageService.storeAttachment(
                    file, type, "complaints/" + complaint.getTicketId()
            );
            ComplaintAttachment att = new ComplaintAttachment();
            att.setComplaint(complaint);
            att.setMessage(message);
            att.setUploadedByUser(uploader);
            att.setAttachmentType(type);
            att.setFileName(stored.fileName());
            att.setContentType(stored.contentType());
            att.setFileSizeBytes(stored.sizeBytes());
            att.setStorageProvider(stored.provider());
            att.setCloudinaryPublicId(stored.publicId());
            att.setFileUrl(stored.url());
            att.setPrivate(true);
            attachmentRepository.save(att);
        }
    }

    public ComplaintSummaryDto toSummaryDto(Complaint c) {
        return new ComplaintSummaryDto(
                c.getId(),
                c.getTicketId(),
                c.getCustomer().getId(),
                c.getContactName(),
                c.getContactMobile(),
                c.getProductNameSnapshot(),
                c.getProductCategorySnapshot(),
                c.getProductModelSnapshot(),
                c.getComplaintCategory(),
                c.getTitle(),
                c.getPriority(),
                c.getStatus(),
                c.getServiceLocation(),
                c.getPreferredServiceDate(),
                toTechBrief(c.getAssignedTechnician()),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    private ComplaintDetailDto buildDetailDto(Complaint c, boolean includeInternalNotes, boolean onlyTechVisible) {
        List<ComplaintAttachment> allAtts = attachmentRepository.findByComplaintIdOrderByCreatedAtAsc(c.getId());
        List<AttachmentDto> attDtos = allAtts.stream().map(this::toAttachmentDto).toList();

        List<StatusHistoryDto> histDtos = statusHistoryRepository.findByComplaintIdOrderByCreatedAtAsc(c.getId())
                .stream()
                .map(h -> new StatusHistoryDto(
                        h.getId(),
                        h.getPreviousStatus(),
                        h.getNewStatus(),
                        h.getChangedByUser().getFullName(),
                        h.getChangedByUser().getRole().getName().name(),
                        h.getRemarks(),
                        h.getCreatedAt()
                ))
                .toList();

        List<MessageDto> msgDtos = messageRepository.findByComplaintIdOrderByCreatedAtAsc(c.getId())
                .stream()
                .map(m -> toMessageDto(m, allAtts))
                .toList();

        List<InternalNoteDto> noteDtos = List.of();
        if (includeInternalNotes) {
            List<ComplaintInternalNote> notes = onlyTechVisible
                    ? internalNoteRepository.findByComplaintIdAndTechnicianVisibleTrueOrderByCreatedAtAsc(c.getId())
                    : internalNoteRepository.findByComplaintIdOrderByCreatedAtAsc(c.getId());
            noteDtos = notes.stream().map(this::toInternalNoteDto).toList();
        }

        List<ServiceAppointmentDto> apptDtos = appointmentRepository.findByComplaintIdOrderByServiceDateDescCreatedAtDesc(c.getId())
                .stream()
                .map(appointmentService::toDto)
                .toList();

        return new ComplaintDetailDto(
                c.getId(),
                c.getTicketId(),
                c.getCustomer().getId(),
                c.getContactName(),
                c.getContactMobile(),
                c.getContactEmail(),
                c.getServiceLocation(),
                c.getInstallationAddress(),
                c.getProduct() != null ? c.getProduct().getId() : null,
                c.getProductNameSnapshot(),
                c.getProductCategorySnapshot(),
                c.getProductModelSnapshot(),
                c.getSerialNumber(),
                c.getPurchaseDate(),
                c.getInvoiceNumber(),
                c.getDeclaredWarrantyStatus(),
                c.getComplaintCategory(),
                c.getTitle(),
                c.getDescription(),
                c.getPriority(),
                c.getPreferredServiceDate(),
                c.getPreferredContactMethod(),
                c.getStatus(),
                toTechBrief(c.getAssignedTechnician()),
                c.getResolutionNotes(),
                c.getResolvedAt(),
                c.getClosedAt(),
                c.getSlaDueAt(),
                c.getCreatedAt(),
                c.getUpdatedAt(),
                attDtos,
                histDtos,
                msgDtos,
                noteDtos,
                apptDtos
        );
    }

    private AttachmentDto toAttachmentDto(ComplaintAttachment a) {
        return new AttachmentDto(
                a.getId(),
                a.getAttachmentType(),
                a.getFileName(),
                a.getContentType(),
                a.getFileSizeBytes(),
                "/api/attachments/" + a.getId() + "/download",
                a.getUploadedByUser().getFullName(),
                a.getUploadedByUser().getRole().getName().name(),
                a.getCreatedAt()
        );
    }

    private MessageDto toMessageDto(ComplaintMessage m, List<ComplaintAttachment> allAtts) {
        List<AttachmentDto> msgAtts = allAtts.stream()
                .filter(a -> a.getMessage() != null && a.getMessage().getId().equals(m.getId()))
                .map(this::toAttachmentDto)
                .toList();
        return new MessageDto(
                m.getId(),
                m.getSenderUser().getFullName(),
                m.getSenderRole(),
                m.getMessageText(),
                msgAtts,
                m.getCreatedAt()
        );
    }

    private InternalNoteDto toInternalNoteDto(ComplaintInternalNote n) {
        return new InternalNoteDto(
                n.getId(),
                n.getAuthorUser().getFullName(),
                n.getAuthorUser().getRole().getName().name(),
                n.getNoteText(),
                n.isTechnicianVisible(),
                n.getCreatedAt()
        );
    }

    private AssignedTechnicianBriefDto toTechBrief(Technician t) {
        if (t == null) return null;
        return new AssignedTechnicianBriefDto(
                t.getId(),
                t.getEmployeeCode(),
                t.getUser().getFullName(),
                t.getUser().getMobileNumber(),
                t.getSpecialization()
        );
    }

    private String trimOrNull(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }

    private String truncate(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max) + "...";
    }
}
