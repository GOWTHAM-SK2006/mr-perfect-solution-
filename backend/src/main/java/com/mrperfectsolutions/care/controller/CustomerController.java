package com.mrperfectsolutions.care.controller;

import com.mrperfectsolutions.care.dto.ApiResponse;
import com.mrperfectsolutions.care.dto.PagedResponse;
import com.mrperfectsolutions.care.dto.complaint.ComplaintDtos.*;
import com.mrperfectsolutions.care.dto.customer.CustomerDtos.CustomerProfileDto;
import com.mrperfectsolutions.care.dto.customer.CustomerDtos.UpdateCustomerProfileRequest;
import com.mrperfectsolutions.care.dto.warranty.WarrantyDtos.WarrantyRecordDto;
import com.mrperfectsolutions.care.security.SecurityUtils;
import com.mrperfectsolutions.care.security.UserPrincipal;
import com.mrperfectsolutions.care.service.ComplaintService;
import com.mrperfectsolutions.care.service.CustomerService;
import com.mrperfectsolutions.care.service.WarrantyService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/customer")
@Tag(name = "Customer Portal")
public class CustomerController {

    private final CustomerService customerService;
    private final ComplaintService complaintService;
    private final WarrantyService warrantyService;

    public CustomerController(
            CustomerService customerService,
            ComplaintService complaintService,
            WarrantyService warrantyService
    ) {
        this.customerService = customerService;
        this.complaintService = complaintService;
        this.warrantyService = warrantyService;
    }

    @GetMapping("/dashboard")
    public ApiResponse<CustomerDashboardDto> getDashboard() {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok(complaintService.getCustomerDashboard(principal.getId()));
    }

    @GetMapping("/profile")
    public ApiResponse<CustomerProfileDto> getProfile() {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok(customerService.getOwnProfile(principal.getId()));
    }

    @PutMapping("/profile")
    public ApiResponse<CustomerProfileDto> updateProfile(@Valid @RequestBody UpdateCustomerProfileRequest req) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Profile updated.", customerService.updateOwnProfile(principal.getId(), req));
    }

    @GetMapping("/complaints")
    public ApiResponse<PagedResponse<ComplaintSummaryDto>> getComplaints(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok(complaintService.getCustomerComplaints(principal.getId(), page, size));
    }

    @PostMapping(value = "/complaints", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<ComplaintDetailDto>> createComplaintJson(
            @Valid @RequestBody CreateComplaintRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        ComplaintDetailDto created = complaintService.createComplaint(
                principal.getId(), req, List.of(), List.of(), List.of(), SecurityUtils.extractClientIp(request)
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Complaint submitted successfully.", created));
    }

    @PostMapping(value = "/complaints", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<ComplaintDetailDto>> createComplaintMultipart(
            @Valid @RequestPart("complaint") CreateComplaintRequest req,
            @RequestPart(value = "invoices", required = false) List<MultipartFile> invoices,
            @RequestPart(value = "photos", required = false) List<MultipartFile> photos,
            @RequestPart(value = "videos", required = false) List<MultipartFile> videos,
            HttpServletRequest request
    ) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        ComplaintDetailDto created = complaintService.createComplaint(
                principal.getId(), req, invoices, photos, videos, SecurityUtils.extractClientIp(request)
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Complaint submitted successfully.", created));
    }

    @GetMapping("/complaints/{id}")
    public ApiResponse<ComplaintDetailDto> getComplaintDetail(@PathVariable UUID id) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok(complaintService.getCustomerComplaintDetail(principal.getId(), id));
    }

    @PostMapping(value = "/complaints/{id}/messages", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<MessageDto>> addMessageJson(
            @PathVariable UUID id,
            @Valid @RequestBody ReplyRequest req
    ) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        MessageDto msg = complaintService.addCustomerMessage(principal.getId(), id, req.messageText(), List.of());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Message sent.", msg));
    }

    @PostMapping(value = "/complaints/{id}/messages", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<MessageDto>> addMessageMultipart(
            @PathVariable UUID id,
            @RequestPart("messageText") String messageText,
            @RequestPart(value = "attachments", required = false) List<MultipartFile> attachments
    ) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        MessageDto msg = complaintService.addCustomerMessage(principal.getId(), id, messageText, attachments);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Message sent.", msg));
    }

    @GetMapping("/warranties")
    public ApiResponse<List<WarrantyRecordDto>> getWarranties() {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok(warrantyService.listCustomerWarranties(principal.getId()));
    }
}
