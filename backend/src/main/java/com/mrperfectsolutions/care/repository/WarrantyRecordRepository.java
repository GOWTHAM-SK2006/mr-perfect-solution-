package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.WarrantyRecord;
import com.mrperfectsolutions.care.domain.enums.WarrantyStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface WarrantyRecordRepository extends JpaRepository<WarrantyRecord, UUID> {
    List<WarrantyRecord> findByCustomerIdOrderByCreatedAtDesc(UUID customerId);
    List<WarrantyRecord> findAllByOrderByCreatedAtDesc();
    List<WarrantyRecord> findByWarrantyEndDateBetweenOrderByWarrantyEndDateAsc(LocalDate from, LocalDate to);
    List<WarrantyRecord> findByWarrantyStatusOrderByWarrantyEndDateAsc(WarrantyStatus status);
}
