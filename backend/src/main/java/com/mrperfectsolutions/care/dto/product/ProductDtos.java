package com.mrperfectsolutions.care.dto.product;

import com.mrperfectsolutions.care.domain.enums.ProductItemType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class ProductDtos {
    private ProductDtos() {}

    public record ProductCategoryDto(
            UUID id,
            String name,
            String slug,
            String description,
            int displayOrder,
            boolean active
    ) {}

    public record ProductCategoryRequest(
            @NotBlank(message = "Category name is required") @Size(max = 150) String name,
            @Size(max = 1000) String description,
            int displayOrder,
            boolean active
    ) {}

    public record ProductDto(
            UUID id,
            UUID categoryId,
            String categoryName,
            String name,
            String modelNumber,
            String sku,
            String description,
            ProductItemType itemType,
            String imageUrl,
            Integer defaultWarrantyMonths,
            boolean requiresSerialNumber,
            boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record ProductRequest(
            @NotNull(message = "Category is required") UUID categoryId,
            @NotBlank(message = "Product name is required") @Size(max = 200) String name,
            @Size(max = 120) String modelNumber,
            @Size(max = 100) String sku,
            @Size(max = 2000) String description,
            @NotNull ProductItemType itemType,
            @Size(max = 1000) String imageUrl,
            @Min(value = 0, message = "Warranty duration must be 0 or greater") Integer defaultWarrantyMonths,
            boolean requiresSerialNumber,
            boolean active
    ) {}
}

