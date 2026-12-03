package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.config.AppProperties;
import com.mrperfectsolutions.care.domain.entity.Customer;
import com.mrperfectsolutions.care.domain.entity.RefreshToken;
import com.mrperfectsolutions.care.domain.entity.Role;
import com.mrperfectsolutions.care.domain.entity.User;
import com.mrperfectsolutions.care.domain.enums.RoleName;
import com.mrperfectsolutions.care.dto.auth.AuthDtos.*;
import com.mrperfectsolutions.care.exception.BadRequestException;
import com.mrperfectsolutions.care.exception.ConflictException;
import com.mrperfectsolutions.care.exception.ForbiddenException;
import com.mrperfectsolutions.care.exception.UnauthorizedException;
import com.mrperfectsolutions.care.repository.CustomerRepository;
import com.mrperfectsolutions.care.repository.RefreshTokenRepository;
import com.mrperfectsolutions.care.repository.RoleRepository;
import com.mrperfectsolutions.care.repository.UserRepository;
import com.mrperfectsolutions.care.security.JwtService;
import com.mrperfectsolutions.care.security.RateLimitService;
import com.mrperfectsolutions.care.security.UserPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

@Service
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CustomerRepository customerRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AppProperties appProperties;
    private final RateLimitService rateLimitService;
    private final EmailService emailService;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            CustomerRepository customerRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AppProperties appProperties,
            RateLimitService rateLimitService,
            EmailService emailService,
            NotificationService notificationService,
            AuditLogService auditLogService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.customerRepository = customerRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.appProperties = appProperties;
        this.rateLimitService = rateLimitService;
        this.emailService = emailService;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public AuthSessionResult registerCustomer(RegisterRequest req, String userAgent, String ipAddress) {
        if (!req.password().equals(req.confirmPassword())) {
            throw new BadRequestException("Password and confirm password do not match.");
        }
        String email = req.email().trim().toLowerCase();
        String mobile = CredentialGuard.normalizeMobile(req.mobileNumber());

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with this email address already exists.");
        }
        if (userRepository.existsByMobileNumber(mobile)) {
            throw new ConflictException("An account with this mobile number already exists.");
        }

        Role customerRole = roleRepository.findByName(RoleName.CUSTOMER)
                .orElseThrow(() -> new IllegalStateException("CUSTOMER role not configured."));

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setMobileNumber(mobile);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(customerRole);
        user.setActive(true);
        user.setMustChangePassword(false);
        user.setLastLoginAt(Instant.now());
        User savedUser = userRepository.save(user);

        Customer customer = new Customer();
        customer.setUser(savedUser);
        customer.setAddress(req.address().trim());
        customer.setCity(req.city().trim());
        customer.setState(req.state().trim());
        customer.setPinCode(req.pinCode().trim());
        customerRepository.save(customer);

        notificationService.notifyAllAdmins(
                null,
                "CUSTOMER_REGISTERED",
                "New Customer Registered",
                "Customer " + savedUser.getFullName() + " (" + savedUser.getMobileNumber() + ") registered on MR. PERFECT CARE.",
                false
        );

        auditLogService.logUser(savedUser, "CUSTOMER_REGISTERED", "CUSTOMER", customer.getId().toString(),
                "Registered new customer account", ipAddress);

        return issueSession(savedUser, userAgent, ipAddress);
    }

    @Transactional
    public AuthSessionResult login(LoginRequest req, RoleName expectedRole, String userAgent, String ipAddress) {
        rateLimitService.checkLimit(
                "login:" + ipAddress,
                appProperties.getRateLimit().getLoginMaxPerMinute(),
                "Too many login attempts. Please wait a minute before trying again."
        );

        String identifier = req.identifier().trim();
        Optional<User> found = identifier.contains("@")
                ? userRepository.findByEmailIgnoreCase(identifier.toLowerCase())
                : userRepository.findByMobileNumber(CredentialGuard.normalizeMobile(identifier));

        if (found.isEmpty()) {
            found = userRepository.findByEmailIgnoreCaseOrMobileNumber(identifier.toLowerCase(), CredentialGuard.normalizeMobile(identifier));
        }

        User user = found.orElseThrow(() -> new UnauthorizedException("Invalid login credentials."));
        if (!user.isActive()) {
            throw new ForbiddenException("Your account is deactivated. Please contact Mr. Perfect Solutions support.");
        }
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(Instant.now())) {
            throw new ForbiddenException("Account temporarily locked due to repeated failed attempts. Please try again later.");
        }
        if (expectedRole != null && user.getRole().getName() != expectedRole) {
            throw new ForbiddenException("Please sign in through the portal matching your account role.");
        }

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);
            if (attempts >= 5) {
                user.setLockedUntil(Instant.now().plus(15, ChronoUnit.MINUTES));
            }
            userRepository.save(user);
            throw new UnauthorizedException("Invalid login credentials.");
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        auditLogService.logUser(user, "USER_LOGIN", "USER", user.getId().toString(),
                "Successful login (" + user.getRole().getName().name() + ")", ipAddress);

        return issueSession(user, userAgent, ipAddress);
    }

    @Transactional
    public AuthSessionResult refresh(String rawRefreshToken, String userAgent, String ipAddress) {
        if (!StringUtils.hasText(rawRefreshToken)) {
            throw new UnauthorizedException("Refresh token missing.");
        }
        String hash = sha256Hex(rawRefreshToken);
        RefreshToken existing = refreshTokenRepository.findByTokenHashAndRevokedFalse(hash)
                .orElseThrow(() -> new UnauthorizedException("Session expired. Please sign in again."));

        if (existing.getExpiresAt().isBefore(Instant.now()) || !existing.getUser().isActive()) {
            existing.setRevoked(true);
            refreshTokenRepository.save(existing);
            throw new UnauthorizedException("Session expired. Please sign in again.");
        }

        existing.setRevoked(true);
        refreshTokenRepository.save(existing);

        return issueSession(existing.getUser(), userAgent, ipAddress);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (!StringUtils.hasText(rawRefreshToken)) return;
        refreshTokenRepository.findByTokenHashAndRevokedFalse(sha256Hex(rawRefreshToken))
                .ifPresent(token -> {
                    token.setRevoked(true);
                    refreshTokenRepository.save(token);
                });
    }

    @Transactional
    public ForgotPasswordResult forgotPassword(ForgotPasswordRequest req, String ipAddress) {
        rateLimitService.checkLimit(
                "forgot:" + ipAddress,
                appProperties.getRateLimit().getForgotPasswordMaxPerMinute(),
                "Too many password reset requests. Please try again later."
        );

        String identifier = req.identifier().trim();
        Optional<User> userOpt = identifier.contains("@")
                ? userRepository.findByEmailIgnoreCase(identifier.toLowerCase())
                : userRepository.findByMobileNumber(CredentialGuard.normalizeMobile(identifier));

        if (userOpt.isEmpty()) {
            return new ForgotPasswordResult(true, emailService.isSmtpConfigured(),
                    "If a matching account exists, password reset instructions have been processed.");
        }

        User user = userOpt.get();
        String rawToken = generateRandomToken();
        user.setPasswordResetTokenHash(sha256Hex(rawToken));
        user.setPasswordResetExpiresAt(Instant.now().plus(30, ChronoUnit.MINUTES));
        userRepository.save(user);

        if (emailService.isSmtpConfigured()) {
            String resetUrl = appProperties.getCors().getAllowedOrigins().split(",")[0].trim()
                    + "/reset-password?token=" + rawToken;
            String body = "<p>Hello " + user.getFullName() + ",</p>"
                    + "<p>Use the link below to reset your MR. PERFECT CARE password (valid for 30 minutes):</p>"
                    + "<p><a href='" + resetUrl + "'>Reset Password</a></p>"
                    + "<p>Or enter reset token: <strong>" + rawToken + "</strong></p>";
            emailService.sendEmail(user.getEmail(), "MR. PERFECT CARE - Password Reset", body);
            return new ForgotPasswordResult(true, true, "Password reset instructions sent to your registered email.");
        }

        return new ForgotPasswordResult(true, false,
                "SMTP email delivery is not configured on this server. Please contact Mr. Perfect Solutions support to complete password recovery.");
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        if (!req.newPassword().equals(req.confirmPassword())) {
            throw new BadRequestException("New password and confirm password do not match.");
        }
        User user = userRepository.findByPasswordResetTokenHash(sha256Hex(req.token().trim()))
                .orElseThrow(() -> new BadRequestException("Invalid or expired password reset token."));

        if (user.getPasswordResetExpiresAt() == null || user.getPasswordResetExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("Password reset token has expired.");
        }

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setPasswordResetTokenHash(null);
        user.setPasswordResetExpiresAt(null);
        user.setMustChangePassword(false);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);
        refreshTokenRepository.revokeAllActiveByUserId(user.getId());
    }

    @Transactional
    public AuthSessionResult changePassword(UserPrincipal principal, ChangePasswordRequest req, String userAgent, String ipAddress) {
        if (!req.newPassword().equals(req.confirmPassword())) {
            throw new BadRequestException("New password and confirm password do not match.");
        }
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new UnauthorizedException("User not found."));

        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        if (passwordEncoder.matches(req.newPassword(), user.getPasswordHash())) {
            throw new BadRequestException("New password must be different from your current password.");
        }

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setMustChangePassword(false);
        userRepository.save(user);
        refreshTokenRepository.revokeAllActiveByUserId(user.getId());

        auditLogService.logUser(user, "PASSWORD_CHANGED", "USER", user.getId().toString(),
                "User changed password", ipAddress);

        return issueSession(user, userAgent, ipAddress);
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getCurrentUser(UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new UnauthorizedException("User not found."));
        return toSummary(user);
    }

    private AuthSessionResult issueSession(User user, String userAgent, String ipAddress) {
        String accessToken = jwtService.generateAccessToken(user);
        String rawRefreshToken = generateRandomToken();

        RefreshToken rt = new RefreshToken();
        rt.setUser(user);
        rt.setTokenHash(sha256Hex(rawRefreshToken));
        rt.setExpiresAt(Instant.now().plusMillis(appProperties.getJwt().getRefreshExpirationMs()));
        rt.setUserAgent(userAgent != null && userAgent.length() > 490 ? userAgent.substring(0, 490) : userAgent);
        rt.setIpAddress(ipAddress);
        refreshTokenRepository.save(rt);

        long expiresInSec = appProperties.getJwt().getAccessExpirationMs() / 1000L;
        return new AuthSessionResult(new AuthResponse(accessToken, expiresInSec, toSummary(user)), rawRefreshToken);
    }

    public UserSummaryDto toSummary(User user) {
        return new UserSummaryDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getMobileNumber(),
                user.getRole().getName(),
                user.isMustChangePassword(),
                user.getLastLoginAt()
        );
    }

    private String generateRandomToken() {
        byte[] bytes = new byte[48];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String sha256Hex(String input) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    public record AuthSessionResult(AuthResponse response, String rawRefreshToken) {}
    public record ForgotPasswordResult(boolean processed, boolean emailSent, String message) {}
}
