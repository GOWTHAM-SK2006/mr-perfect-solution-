package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.ComplaintMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ComplaintMessageRepository extends JpaRepository<ComplaintMessage, UUID> {
    List<ComplaintMessage> findByComplaintIdOrderByCreatedAtAsc(UUID complaintId);
}

