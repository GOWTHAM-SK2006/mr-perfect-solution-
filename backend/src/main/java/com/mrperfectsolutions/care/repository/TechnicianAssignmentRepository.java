package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.TechnicianAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TechnicianAssignmentRepository extends JpaRepository<TechnicianAssignment, UUID> {
    List<TechnicianAssignment> findByComplaintIdOrderByAssignedAtDesc(UUID complaintId);
    Optional<TechnicianAssignment> findByComplaintIdAndCurrentTrue(UUID complaintId);
    List<TechnicianAssignment> findByTechnicianIdOrderByAssignedAtDesc(UUID technicianId);
    Optional<TechnicianAssignment> findByIdAndTechnicianId(UUID id, UUID technicianId);
    Optional<TechnicianAssignment> findByComplaintIdAndTechnicianIdAndCurrentTrue(UUID complaintId, UUID technicianId);
}
