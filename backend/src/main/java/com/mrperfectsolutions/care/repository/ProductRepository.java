package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID> {
    List<Product> findByActiveTrueOrderByNameAsc();
    List<Product> findByCategoryIdAndActiveTrueOrderByNameAsc(UUID categoryId);
    List<Product> findAllByOrderByCreatedAtDesc();
}
