package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.ProductCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProductCategoryRepository extends JpaRepository<ProductCategory, UUID> {
    List<ProductCategory> findByActiveTrueOrderByDisplayOrderAscNameAsc();
    List<ProductCategory> findAllByOrderByDisplayOrderAscNameAsc();
    Optional<ProductCategory> findBySlug(String slug);
    boolean existsBySlug(String slug);
    boolean existsByNameIgnoreCase(String name);
}
