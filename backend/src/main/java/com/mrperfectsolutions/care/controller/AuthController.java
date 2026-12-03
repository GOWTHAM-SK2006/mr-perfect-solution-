package com.mrperfectsolutions.care.controller;

import com.mrperfectsolutions.care.config.AppProperties;
import com.mrperfectsolutions.care.domain.enums.RoleName;
import com.mrperfectsolutions.care.dto.ApiResponse;
import com.mrperfectsolutions.care.dto.auth.AuthDtos.*;
import com.mrperfectsolutions.care.security.SecurityUtils;
import com.mrperfectsolutions.care.security.UserPrincipal;
import com.mrperfectsolutions.care.service.AuthService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication")
public class AuthController {

    private static final String REFRESH_COOKIE_NAME = "mpc_refresh_token";

    private final AuthService authService;
    private final AppProperties appProperties;

    public AuthController(AuthService authService, AppProperties appProperties) {
        this.authService = authService;
        this.appProperties = appProperties;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @Valid @RequestBody RegisterRequest req,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        AuthService.AuthSessionResult result = authService.registerCustomer(
                req,
                request.getHeader("User-Agent"),
                SecurityUtils.extractClientIp(request)
        );
        addRefreshCookie(response, result.rawRefreshToken(), Duration.ofMillis(appProperties.getJwt().getRefreshExpirationMs()));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Registration successful.", result.response()));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest req,
            @RequestParam(name = "portal", required = false) RoleName expectedRole,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        AuthService.AuthSessionResult result = authService.login(
                req,
                expectedRole,
                request.getHeader("User-Agent"),
                SecurityUtils.extractClientIp(request)
        );
        addRefreshCookie(response, result.rawRefreshToken(), Duration.ofMillis(appProperties.getJwt().getRefreshExpirationMs()));
        return ResponseEntity.ok(ApiResponse.ok("Login successful.", result.response()));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        String rawToken = extractRefreshCookie(request);
        AuthService.AuthSessionResult result = authService.refresh(
                rawToken,
                request.getHeader("User-Agent"),
                SecurityUtils.extractClientIp(request)
        );
        addRefreshCookie(response, result.rawRefreshToken(), Duration.ofMillis(appProperties.getJwt().getRefreshExpirationMs()));
        return ResponseEntity.ok(ApiResponse.ok("Session refreshed.", result.response()));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        String rawToken = extractRefreshCookie(request);
        authService.logout(rawToken);
        addRefreshCookie(response, "", Duration.ZERO);
        return ResponseEntity.ok(ApiResponse.ok("Logged out.", null));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<AuthService.ForgotPasswordResult>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest req,
            HttpServletRequest request
    ) {
        AuthService.ForgotPasswordResult res = authService.forgotPassword(req, SecurityUtils.extractClientIp(request));
        return ResponseEntity.ok(ApiResponse.ok(res.message(), res));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req);
        return ResponseEntity.ok(ApiResponse.ok("Password reset successfully. Please sign in.", null));
    }

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<AuthResponse>> changePassword(
            @Valid @RequestBody ChangePasswordRequest req,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        AuthService.AuthSessionResult result = authService.changePassword(
                principal,
                req,
                request.getHeader("User-Agent"),
                SecurityUtils.extractClientIp(request)
        );
        addRefreshCookie(response, result.rawRefreshToken(), Duration.ofMillis(appProperties.getJwt().getRefreshExpirationMs()));
        return ResponseEntity.ok(ApiResponse.ok("Password updated successfully.", result.response()));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserSummaryDto>> me() {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ResponseEntity.ok(ApiResponse.ok(authService.getCurrentUser(principal)));
    }

    private void addRefreshCookie(HttpServletResponse response, String value, Duration maxAge) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, value)
                .httpOnly(true)
                .secure(appProperties.getCookie().isSecure())
                .sameSite(appProperties.getCookie().getSameSite())
                .path("/api/auth")
                .maxAge(maxAge)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private String extractRefreshCookie(HttpServletRequest request) {
        if (request.getCookies() == null) return null;
        for (Cookie c : request.getCookies()) {
            if (REFRESH_COOKIE_NAME.equals(c.getName())) {
                return c.getValue();
            }
        }
        return null;
    }
}
