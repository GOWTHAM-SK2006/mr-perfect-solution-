package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface CustomerRepository extends JpaRepository<Customer, UUID> {
    Optional<Customer> findByUserId(UUID userId);

    @Query("""
            SELECT c FROM Customer c
            JOIN c.user u
            WHERE (:q IS NULL OR :q = ''
              OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :q, '%'))
              OR LOWER(u.email) LIKE LOWER(CONCAT('%', :q, '%'))
              OR u.mobileNumber LIKE CONCAT('%', :q, '%')
              OR LOWER(c.city) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY c.createdAt DESC
            """)
    Page<Customer> searchCustomers(@Param("q") String query, Pageable pageable);
}
