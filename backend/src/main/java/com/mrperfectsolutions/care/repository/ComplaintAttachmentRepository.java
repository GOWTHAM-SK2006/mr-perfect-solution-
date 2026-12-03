package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.ComplaintAttachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ComplaintAttachmentRepository extends JpaRepository<ComplaintAttachment, UUID> {
    List<ComplaintAttachment> findByComplaintIdOrderByCreatedAtAsc(UUID complaintId);
    List<ComplaintAttachment> findByMessageIdOrderByCreatedAtAsc(UUID messageId);
}
