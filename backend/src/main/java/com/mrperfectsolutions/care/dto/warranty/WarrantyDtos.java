package com.mrperfectsolutions.care.dto.warranty;

import com.mrperfectsolutions.care.domain.enums.WarrantyStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public final class WarrantyDtos {
    private WarrantyDtos() {}

    public record WarrantyRecordDto(
            UUID id,
            UUID customerId,
            String customerName,
            String customerMobile,
            UUID productId,
            String productName,
            String productModel,
            String invoiceNumber,
            String serialNumber,
            LocalDate purchaseDate,
            LocalDate warrantyStartDate,
            LocalDate warrantyEndDate,
            Integer warrantyMonths,
            WarrantyStatus warrantyStatus,
            long daysRemaining,
            String notes,
            Instant createdAt
    ) {}

    public record CreateWarrantyRequest(
            @NotNull(message = "Customer is required") UUID customerId,
            @NotNull(message = "Product is required") UUID productId,
            @Size(max = 120) String invoiceNumber,
            @Size(max = 150) String serialNumber,
            LocalDate purchaseDate,
            LocalDate warrantyStartDate,
            LocalDate warrantyEndDate,
            @Min(0) Integer warrantyMonths,
            WarrantyStatus warrantyStatus,
            @Size(max = 500) String installationAddress,
            @Size(max = 2000) String notes
    ) {}

    public record UpdateWarrantyRequest(
            @Size(max = 120) String invoiceNumber,
            @Size(max = 150) String serialNumber,
            LocalDate purchaseDate,
            LocalDate warrantyStartDate,
            LocalDate warrantyEndDate,
            @Min(0) Integer warrantyMonths,
            WarrantyStatus warrantyStatus,
            @Size(max = 2000) String notes
    ) {}
}

