package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.Technician;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TechnicianRepository extends JpaRepository<Technician, UUID> {
    Optional<Technician> findByUserId(UUID userId);
    List<Technician> findByActiveTrueOrderByUserFullNameAsc();
    List<Technician> findAllByOrderByCreatedAtDesc();
    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);
}
