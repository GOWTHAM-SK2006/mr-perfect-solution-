package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.ComplaintInternalNote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ComplaintInternalNoteRepository extends JpaRepository<ComplaintInternalNote, UUID> {
    List<ComplaintInternalNote> findByComplaintIdOrderByCreatedAtAsc(UUID complaintId);
    List<ComplaintInternalNote> findByComplaintIdAndTechnicianVisibleTrueOrderByCreatedAtAsc(UUID complaintId);
}

