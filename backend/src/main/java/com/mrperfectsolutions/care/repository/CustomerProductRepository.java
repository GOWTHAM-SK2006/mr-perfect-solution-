package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.CustomerProduct;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CustomerProductRepository extends JpaRepository<CustomerProduct, UUID> {
    List<CustomerProduct> findByCustomerIdOrderByCreatedAtDesc(UUID customerId);
}

