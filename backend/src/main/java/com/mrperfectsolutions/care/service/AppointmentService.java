package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.*;
import com.mrperfectsolutions.care.domain.enums.AppointmentStatus;
import com.mrperfectsolutions.care.domain.enums.ComplaintStatus;
import com.mrperfectsolutions.care.dto.appointment.AppointmentDtos.*;
import com.mrperfectsolutions.care.exception.ResourceNotFoundException;
import com.mrperfectsolutions.care.repository.*;
import com.mrperfectsolutions.care.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class AppointmentService {

    private final ServiceAppointmentRepository appointmentRepository;
    private final ComplaintRepository complaintRepository;
    private final TechnicianRepository technicianRepository;
    private final UserRepository userRepository;
    private final ComplaintStatusHistoryRepository statusHistoryRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    public AppointmentService(
            ServiceAppointmentRepository appointmentRepository,
            ComplaintRepository complaintRepository,
            TechnicianRepository technicianRepository,
            UserRepository userRepository,
            ComplaintStatusHistoryRepository statusHistoryRepository,
            NotificationService notificationService,
            AuditLogService auditLogService
    ) {
        this.appointmentRepository = appointmentRepository;
        this.complaintRepository = complaintRepository;
        this.technicianRepository = technicianRepository;
        this.userRepository = userRepository;
        this.statusHistoryRepository = statusHistoryRepository;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<ServiceAppointmentDto> listAllAppointments() {
        return appointmentRepository.findAllByOrderByServiceDateDescCreatedAtDesc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public ServiceAppointmentDto scheduleAppointment(UUID complaintId, ScheduleAppointmentRequest req, UserPrincipal actor, String ip) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        Technician technician = technicianRepository.findById(req.technicianId())
                .orElseThrow(() -> new ResourceNotFoundException("Technician not found."));
        User actorUser = userRepository.findById(actor.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));

        ServiceAppointment appt = new ServiceAppointment();
        appt.setComplaint(complaint);
        appt.setTechnician(technician);
        appt.setScheduledByUser(actorUser);
        appt.setServiceDate(req.serviceDate());
        appt.setServiceTime(req.serviceTime().trim());
        appt.setServiceLocation(req.serviceLocation().trim());
        appt.setServiceInstructions(req.serviceInstructions());
        appt.setStatus(AppointmentStatus.SCHEDULED);
        ServiceAppointment saved = appointmentRepository.save(appt);

        ComplaintStatus prev = complaint.getStatus();
        if (prev == ComplaintStatus.NEW || prev == ComplaintStatus.UNDER_REVIEW || prev == ComplaintStatus.ASSIGNED) {
            complaint.setStatus(ComplaintStatus.SCHEDULED);
            complaint.setAssignedTechnician(technician);
            complaintRepository.save(complaint);

            ComplaintStatusHistory hist = new ComplaintStatusHistory();
            hist.setComplaint(complaint);
            hist.setPreviousStatus(prev);
            hist.setNewStatus(ComplaintStatus.SCHEDULED);
            hist.setChangedByUser(actorUser);
            hist.setRemarks("Service appointment scheduled for " + req.serviceDate() + " (" + req.serviceTime() + ")");
            statusHistoryRepository.save(hist);
        }

        notificationService.notifyUser(
                complaint.getCustomer().getUser(),
                complaint,
                "APPOINTMENT_SCHEDULED",
                "Service Appointment Scheduled (" + complaint.getTicketId() + ")",
                "Visit scheduled on " + req.serviceDate() + " at " + req.serviceTime() + " with technician " + technician.getUser().getFullName() + ".",
                true
        );
        notificationService.notifyUser(
                technician.getUser(),
                complaint,
                "APPOINTMENT_SCHEDULED",
                "Scheduled Service Visit (" + complaint.getTicketId() + ")",
                "Scheduled at " + req.serviceLocation() + " on " + req.serviceDate() + " (" + req.serviceTime() + ").",
                true
        );

        auditLogService.log(actor, "SCHEDULE_APPOINTMENT", "SERVICE_APPOINTMENT", saved.getId().toString(),
                "Scheduled appointment for " + complaint.getTicketId(), ip);
        return toDto(saved);
    }

    @Transactional
    public ServiceAppointmentDto rescheduleAppointment(UUID appointmentId, RescheduleAppointmentRequest req, UserPrincipal actor, String ip) {
        ServiceAppointment appt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found."));
        if (req.technicianId() != null) {
            Technician tech = technicianRepository.findById(req.technicianId())
                    .orElseThrow(() -> new ResourceNotFoundException("Technician not found."));
            appt.setTechnician(tech);
        }
        appt.setServiceDate(req.serviceDate());
        appt.setServiceTime(req.serviceTime().trim());
        if (req.serviceLocation() != null && !req.serviceLocation().isBlank()) {
            appt.setServiceLocation(req.serviceLocation().trim());
        }
        if (req.serviceInstructions() != null) {
            appt.setServiceInstructions(req.serviceInstructions());
        }
        appt.setStatus(AppointmentStatus.RESCHEDULED);
        ServiceAppointment saved = appointmentRepository.save(appt);

        Complaint c = saved.getComplaint();
        notificationService.notifyUser(
                c.getCustomer().getUser(),
                c,
                "APPOINTMENT_RESCHEDULED",
                "Appointment Rescheduled (" + c.getTicketId() + ")",
                "Your service appointment is rescheduled to " + req.serviceDate() + " at " + req.serviceTime() + ".",
                true
        );
        notificationService.notifyUser(
                saved.getTechnician().getUser(),
                c,
                "APPOINTMENT_RESCHEDULED",
                "Visit Rescheduled (" + c.getTicketId() + ")",
                "Rescheduled to " + req.serviceDate() + " at " + req.serviceTime() + ".",
                true
        );
        auditLogService.log(actor, "RESCHEDULE_APPOINTMENT", "SERVICE_APPOINTMENT", saved.getId().toString(),
                "Rescheduled " + c.getTicketId() + " reason: " + (req.reason() == null ? "N/A" : req.reason()), ip);
        return toDto(saved);
    }

    @Transactional
    public ServiceAppointmentDto cancelAppointment(UUID appointmentId, CancelAppointmentRequest req, UserPrincipal actor, String ip) {
        ServiceAppointment appt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found."));
        appt.setStatus(AppointmentStatus.CANCELLED);
        appt.setCancellationReason(req.reason().trim());
        ServiceAppointment saved = appointmentRepository.save(appt);

        Complaint c = saved.getComplaint();
        notificationService.notifyUser(
                c.getCustomer().getUser(),
                c,
                "APPOINTMENT_CANCELLED",
                "Appointment Cancelled (" + c.getTicketId() + ")",
                "Your service appointment was cancelled. Reason: " + req.reason().trim(),
                true
        );
        auditLogService.log(actor, "CANCEL_APPOINTMENT", "SERVICE_APPOINTMENT", saved.getId().toString(),
                "Cancelled " + c.getTicketId() + " reason: " + req.reason().trim(), ip);
        return toDto(saved);
    }

    public ServiceAppointmentDto toDto(ServiceAppointment a) {
        Complaint c = a.getComplaint();
        Technician t = a.getTechnician();
        return new ServiceAppointmentDto(
                a.getId(),
                c.getId(),
                c.getTicketId(),
                c.getContactName(),
                c.getContactMobile(),
                t.getId(),
                t.getUser().getFullName(),
                t.getUser().getMobileNumber(),
                a.getServiceDate(),
                a.getServiceTime(),
                a.getServiceLocation(),
                a.getServiceInstructions(),
                a.getStatus(),
                a.getCancellationReason(),
                a.getCreatedAt()
        );
    }
}
