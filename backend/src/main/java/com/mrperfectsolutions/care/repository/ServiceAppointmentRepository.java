package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.ServiceAppointment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ServiceAppointmentRepository extends JpaRepository<ServiceAppointment, UUID> {
    List<ServiceAppointment> findByComplaintIdOrderByServiceDateDescCreatedAtDesc(UUID complaintId);
    List<ServiceAppointment> findByTechnicianIdOrderByServiceDateAsc(UUID technicianId);
    List<ServiceAppointment> findAllByOrderByServiceDateDescCreatedAtDesc();
}
