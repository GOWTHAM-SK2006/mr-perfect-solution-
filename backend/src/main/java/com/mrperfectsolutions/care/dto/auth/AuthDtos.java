package com.mrperfectsolutions.care.dto.auth;

import com.mrperfectsolutions.care.domain.enums.RoleName;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Full name is required") @Size(min = 2, max = 150) String fullName,
            @NotBlank(message = "Mobile number is required") @Pattern(regexp = "^[0-9+\\-\\s]{10,18}$", message = "Enter a valid mobile number") String mobileNumber,
            @NotBlank(message = "Email address is required") @Email(message = "Enter a valid email address") String email,
            @NotBlank(message = "Password is required") @Size(min = 8, max = 100, message = "Password must be at least 8 characters") String password,
            @NotBlank(message = "Confirm password is required") String confirmPassword,
            @NotBlank(message = "Address is required") @Size(max = 500) String address,
            @NotBlank(message = "City is required") @Size(max = 120) String city,
            @NotBlank(message = "State is required") @Size(max = 120) String state,
            @NotBlank(message = "PIN code is required") @Pattern(regexp = "^[A-Za-z0-9\\-\\s]{4,12}$", message = "Enter a valid PIN code") String pinCode
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email or mobile number is required") String identifier,
            @NotBlank(message = "Password is required") String password
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank(message = "Email or mobile number is required") String identifier
    ) {}

    public record ResetPasswordRequest(
            @NotBlank(message = "Reset token is required") String token,
            @NotBlank(message = "New password is required") @Size(min = 8, max = 100) String newPassword,
            @NotBlank(message = "Confirm password is required") String confirmPassword
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank(message = "New password is required") @Size(min = 8, max = 100) String newPassword,
            @NotBlank(message = "Confirm password is required") String confirmPassword
    ) {}

    public record UserSummaryDto(
            UUID id,
            String fullName,
            String email,
            String mobileNumber,
            RoleName role,
            boolean mustChangePassword,
            Instant lastLoginAt
    ) {}

    public record AuthResponse(
            String accessToken,
            long expiresInSeconds,
            UserSummaryDto user
    ) {}
}
