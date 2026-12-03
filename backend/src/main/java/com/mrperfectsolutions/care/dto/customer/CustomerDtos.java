package com.mrperfectsolutions.care.dto.customer;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class CustomerDtos {
    private CustomerDtos() {}

    public record CustomerProfileDto(
            UUID customerId,
            UUID userId,
            String fullName,
            String email,
            String mobileNumber,
            String address,
            String city,
            String state,
            String pinCode,
            String alternatePhone,
            Instant createdAt
    ) {}

    public record UpdateCustomerProfileRequest(
            @NotBlank(message = "Full name is required") @Size(min = 2, max = 150) String fullName,
            @NotBlank(message = "Address is required") @Size(max = 500) String address,
            @NotBlank(message = "City is required") @Size(max = 120) String city,
            @NotBlank(message = "State is required") @Size(max = 120) String state,
            @NotBlank(message = "PIN code is required") @Pattern(regexp = "^[A-Za-z0-9\\-\\s]{4,12}$") String pinCode,
            @Size(max = 20) String alternatePhone
    ) {}

    public record CustomerSummaryDto(
            UUID customerId,
            UUID userId,
            String fullName,
            String email,
            String mobileNumber,
            String city,
            String state,
            String pinCode,
            long totalComplaints,
            Instant createdAt
    ) {}

    public record AdminUpdateCustomerRequest(
            @NotBlank @Size(min = 2, max = 150) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Pattern(regexp = "^[0-9+\\-\\s]{10,18}$") String mobileNumber,
            @NotBlank @Size(max = 500) String address,
            @NotBlank @Size(max = 120) String city,
            @NotBlank @Size(max = 120) String state,
            @NotBlank @Size(max = 15) String pinCode,
            @Size(max = 20) String alternatePhone,
            @NotBlank(message = "Audit reason is required") @Size(max = 300) String auditReason
    ) {}

    public record CustomerProductDto(
            UUID id,
            UUID productId,
            String productName,
            String modelNumber,
            String categoryName,
            String serialNumber,
            String invoiceNumber,
            LocalDate purchaseDate,
            String installationAddress,
            String notes
    ) {}

    public record CustomerDetailDto(
            CustomerProfileDto profile,
            List<CustomerProductDto> purchasedProducts,
            long totalComplaints,
            long activeComplaints,
            long resolvedComplaints
    ) {}
}

