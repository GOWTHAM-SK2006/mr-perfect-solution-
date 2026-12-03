package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.Complaint;
import com.mrperfectsolutions.care.domain.enums.ComplaintStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ComplaintRepository extends JpaRepository<Complaint, UUID>, JpaSpecificationExecutor<Complaint> {

    Optional<Complaint> findByTicketId(String ticketId);
    Optional<Complaint> findByIdempotencyKey(String idempotencyKey);

    Page<Complaint> findByCustomerIdOrderByCreatedAtDesc(UUID customerId, Pageable pageable);
    List<Complaint> findByCustomerIdOrderByCreatedAtDesc(UUID customerId);

    long countByCustomerId(UUID customerId);
    long countByCustomerIdAndStatusIn(UUID customerId, Collection<ComplaintStatus> statuses);

    long countByStatus(ComplaintStatus status);
    long countByStatusIn(Collection<ComplaintStatus> statuses);

    Page<Complaint> findByAssignedTechnicianIdOrderByCreatedAtDesc(UUID technicianId, Pageable pageable);
    List<Complaint> findByAssignedTechnicianId(UUID technicianId);
    long countByAssignedTechnicianIdAndStatusIn(UUID technicianId, Collection<ComplaintStatus> statuses);
    long countByAssignedTechnicianIdAndStatus(UUID technicianId, ComplaintStatus status);

    List<Complaint> findByStatusInAndSlaDueAtBefore(Collection<ComplaintStatus> statuses, Instant cutoff);

    @Query("SELECT c.productNameSnapshot, COUNT(c) FROM Complaint c GROUP BY c.productNameSnapshot ORDER BY COUNT(c) DESC")
    List<Object[]> countGroupedByProduct();

    @Query("SELECT c.complaintCategory, COUNT(c) FROM Complaint c GROUP BY c.complaintCategory ORDER BY COUNT(c) DESC")
    List<Object[]> countGroupedByCategory();

    @Query("SELECT c.status, COUNT(c) FROM Complaint c GROUP BY c.status")
    List<Object[]> countGroupedByStatus();

    @Query(value = """
            SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS ym, COUNT(*) AS cnt
            FROM complaints
            WHERE created_at >= :since
            GROUP BY DATE_TRUNC('month', created_at)
            ORDER BY DATE_TRUNC('month', created_at)
            """, nativeQuery = true)
    List<Object[]> countByMonthSince(@Param("since") Instant since);

    @Query("SELECT c FROM Complaint c WHERE c.createdAt >= :from AND c.createdAt <= :to ORDER BY c.createdAt DESC")
    List<Complaint> findAllInRange(@Param("from") Instant from, @Param("to") Instant to);
}
