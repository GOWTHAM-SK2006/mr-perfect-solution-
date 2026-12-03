package com.mrperfectsolutions.care.controller;

import com.mrperfectsolutions.care.domain.enums.ComplaintPriority;
import com.mrperfectsolutions.care.domain.enums.ComplaintStatus;
import com.mrperfectsolutions.care.dto.ApiResponse;
import com.mrperfectsolutions.care.dto.PagedResponse;
import com.mrperfectsolutions.care.dto.admin.AdminDtos.*;
import com.mrperfectsolutions.care.dto.appointment.AppointmentDtos.*;
import com.mrperfectsolutions.care.dto.complaint.ComplaintDtos.*;
import com.mrperfectsolutions.care.dto.customer.CustomerDtos.*;
import com.mrperfectsolutions.care.dto.product.ProductDtos.*;
import com.mrperfectsolutions.care.dto.technician.TechnicianDtos.*;
import com.mrperfectsolutions.care.dto.warranty.WarrantyDtos.*;
import com.mrperfectsolutions.care.security.SecurityUtils;
import com.mrperfectsolutions.care.security.UserPrincipal;
import com.mrperfectsolutions.care.service.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin Portal")
public class AdminController {

    private final AdminDashboardService dashboardService;
    private final ComplaintService complaintService;
    private final CustomerService customerService;
    private final TechnicianService technicianService;
    private final ProductService productService;
    private final WarrantyService warrantyService;
    private final AppointmentService appointmentService;
    private final ReportService reportService;
    private final SettingsService settingsService;
    private final AuditLogService auditLogService;
    private final StorageService storageService;

    public AdminController(
            AdminDashboardService dashboardService,
            ComplaintService complaintService,
            CustomerService customerService,
            TechnicianService technicianService,
            ProductService productService,
            WarrantyService warrantyService,
            AppointmentService appointmentService,
            ReportService reportService,
            SettingsService settingsService,
            AuditLogService auditLogService,
            StorageService storageService
    ) {
        this.dashboardService = dashboardService;
        this.complaintService = complaintService;
        this.customerService = customerService;
        this.technicianService = technicianService;
        this.productService = productService;
        this.warrantyService = warrantyService;
        this.appointmentService = appointmentService;
        this.reportService = reportService;
        this.settingsService = settingsService;
        this.auditLogService = auditLogService;
        this.storageService = storageService;
    }

    @GetMapping("/dashboard")
    public ApiResponse<AdminDashboardDto> dashboard() {
        return ApiResponse.ok(dashboardService.getDashboardSummary());
    }

    @GetMapping("/complaints")
    public ApiResponse<PagedResponse<ComplaintSummaryDto>> listComplaints(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) ComplaintStatus status,
            @RequestParam(required = false) ComplaintPriority priority,
            @RequestParam(required = false) UUID productId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(complaintService.searchAdminComplaints(
                query, status, priority, productId, fromDate, toDate, page, size
        ));
    }

    @GetMapping("/complaints/{id}")
    public ApiResponse<ComplaintDetailDto> getComplaint(@PathVariable UUID id) {
        return ApiResponse.ok(complaintService.getAdminComplaintDetail(id));
    }

    @PatchMapping("/complaints/{id}/status")
    public ApiResponse<ComplaintDetailDto> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateStatusRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Complaint status updated.",
                complaintService.updateStatusByAdmin(id, req, actor, SecurityUtils.extractClientIp(request)));
    }

    @PostMapping("/complaints/{id}/assign")
    public ApiResponse<ComplaintDetailDto> assignTechnician(
            @PathVariable UUID id,
            @Valid @RequestBody AssignTechnicianRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Technician assigned.",
                complaintService.assignTechnician(id, req, actor, SecurityUtils.extractClientIp(request)));
    }

    @PostMapping(value = "/complaints/{id}/reply", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<MessageDto>> replyJson(
            @PathVariable UUID id,
            @Valid @RequestBody ReplyRequest req
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Reply sent.", complaintService.addAdminReply(id, req.messageText(), List.of(), actor)));
    }

    @PostMapping(value = "/complaints/{id}/reply", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<MessageDto>> replyMultipart(
            @PathVariable UUID id,
            @RequestPart("messageText") String messageText,
            @RequestPart(value = "attachments", required = false) List<MultipartFile> attachments
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Reply sent.", complaintService.addAdminReply(id, messageText, attachments, actor)));
    }

    @PostMapping("/complaints/{id}/notes")
    public ResponseEntity<ApiResponse<InternalNoteDto>> addInternalNote(
            @PathVariable UUID id,
            @Valid @RequestBody InternalNoteRequest req
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Internal note added.", complaintService.addInternalNote(id, req, actor)));
    }

    @GetMapping("/customers")
    public ApiResponse<PagedResponse<CustomerSummaryDto>> listCustomers(
            @RequestParam(required = false) String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(customerService.listCustomersForAdmin(query, page, size));
    }

    @GetMapping("/customers/{id}")
    public ApiResponse<CustomerDetailDto> getCustomer(@PathVariable UUID id) {
        return ApiResponse.ok(customerService.getCustomerDetailForAdmin(id));
    }

    @PutMapping("/customers/{id}")
    public ApiResponse<CustomerProfileDto> updateCustomer(
            @PathVariable UUID id,
            @Valid @RequestBody AdminUpdateCustomerRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Customer contact updated with audit log.",
                customerService.adminUpdateCustomer(id, req, actor, SecurityUtils.extractClientIp(request)));
    }

    @GetMapping("/technicians")
    public ApiResponse<List<TechnicianDto>> listTechnicians() {
        return ApiResponse.ok(technicianService.listAllTechnicians());
    }

    @PostMapping("/technicians")
    public ResponseEntity<ApiResponse<TechnicianDto>> createTechnician(
            @Valid @RequestBody CreateTechnicianRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Technician created.",
                        technicianService.createTechnician(req, actor, SecurityUtils.extractClientIp(request))));
    }

    @PutMapping("/technicians/{id}")
    public ApiResponse<TechnicianDto> updateTechnician(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateTechnicianRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Technician updated.",
                technicianService.updateTechnician(id, req, actor, SecurityUtils.extractClientIp(request)));
    }

    @GetMapping("/products")
    public ApiResponse<List<ProductDto>> listAllProducts() {
        return ApiResponse.ok(productService.listAllProducts());
    }

    @PostMapping("/products")
    public ResponseEntity<ApiResponse<ProductDto>> createProduct(
            @Valid @RequestBody ProductRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Product created.",
                        productService.createProduct(req, actor, SecurityUtils.extractClientIp(request))));
    }

    @PutMapping("/products/{id}")
    public ApiResponse<ProductDto> updateProduct(
            @PathVariable UUID id,
            @Valid @RequestBody ProductRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Product updated.",
                productService.updateProduct(id, req, actor, SecurityUtils.extractClientIp(request)));
    }

    @DeleteMapping("/products/{id}")
    public ApiResponse<Void> deleteProduct(@PathVariable UUID id, HttpServletRequest request) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        productService.deactivateProduct(id, actor, SecurityUtils.extractClientIp(request));
        return ApiResponse.ok("Product deactivated.", null);
    }

    @PostMapping("/products/upload-image")
    public ApiResponse<java.util.Map<String, String>> uploadProductImage(@RequestParam("file") MultipartFile file) {
        StorageService.StoredFileResult stored = storageService.storeAttachment(
                file, com.mrperfectsolutions.care.domain.enums.AttachmentType.PRODUCT_PHOTO, "products"
        );
        return ApiResponse.ok(java.util.Map.of("imageUrl", stored.url()));
    }

    @GetMapping("/product-categories")
    public ApiResponse<List<ProductCategoryDto>> listAllCategories() {
        return ApiResponse.ok(productService.listAllCategories());
    }

    @PostMapping("/product-categories")
    public ResponseEntity<ApiResponse<ProductCategoryDto>> createCategory(
            @Valid @RequestBody ProductCategoryRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Category created.",
                        productService.createCategory(req, actor, SecurityUtils.extractClientIp(request))));
    }

    @PutMapping("/product-categories/{id}")
    public ApiResponse<ProductCategoryDto> updateCategory(
            @PathVariable UUID id,
            @Valid @RequestBody ProductCategoryRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Category updated.",
                productService.updateCategory(id, req, actor, SecurityUtils.extractClientIp(request)));
    }

    @GetMapping("/warranties")
    public ApiResponse<List<WarrantyRecordDto>> listWarranties() {
        return ApiResponse.ok(warrantyService.listAllWarranties());
    }

    @GetMapping("/warranties/expiring")
    public ApiResponse<List<WarrantyRecordDto>> listExpiringWarranties(@RequestParam(defaultValue = "30") int days) {
        return ApiResponse.ok(warrantyService.listExpiringSoon(days));
    }

    @PostMapping("/warranties")
    public ResponseEntity<ApiResponse<WarrantyRecordDto>> createWarranty(
            @Valid @RequestBody CreateWarrantyRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Warranty record created.",
                        warrantyService.createWarranty(req, actor, SecurityUtils.extractClientIp(request))));
    }

    @PutMapping("/warranties/{id}")
    public ApiResponse<WarrantyRecordDto> updateWarranty(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateWarrantyRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Warranty record updated.",
                warrantyService.updateWarranty(id, req, actor, SecurityUtils.extractClientIp(request)));
    }

    @GetMapping("/appointments")
    public ApiResponse<List<ServiceAppointmentDto>> listAppointments() {
        return ApiResponse.ok(appointmentService.listAllAppointments());
    }

    @PostMapping("/complaints/{id}/appointments")
    public ResponseEntity<ApiResponse<ServiceAppointmentDto>> scheduleAppointment(
            @PathVariable UUID id,
            @Valid @RequestBody ScheduleAppointmentRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Appointment scheduled.",
                        appointmentService.scheduleAppointment(id, req, actor, SecurityUtils.extractClientIp(request))));
    }

    @PutMapping("/appointments/{id}/reschedule")
    public ApiResponse<ServiceAppointmentDto> rescheduleAppointment(
            @PathVariable UUID id,
            @Valid @RequestBody RescheduleAppointmentRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Appointment rescheduled.",
                appointmentService.rescheduleAppointment(id, req, actor, SecurityUtils.extractClientIp(request)));
    }

    @PostMapping("/appointments/{id}/cancel")
    public ApiResponse<ServiceAppointmentDto> cancelAppointment(
            @PathVariable UUID id,
            @Valid @RequestBody CancelAppointmentRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Appointment cancelled.",
                appointmentService.cancelAppointment(id, req, actor, SecurityUtils.extractClientIp(request)));
    }

    @GetMapping("/reports")
    public ApiResponse<List<ReportSummaryRowDto>> generateReport(
            @RequestParam(defaultValue = "DAILY") String type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate
    ) {
        return ApiResponse.ok(reportService.generateSummaryReport(type, fromDate, toDate));
    }

    @GetMapping("/reports/export")
    public ResponseEntity<byte[]> exportReport(
            @RequestParam(defaultValue = "DAILY") String type,
            @RequestParam(defaultValue = "csv") String format,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate
    ) {
        if ("xlsx".equalsIgnoreCase(format) || "excel".equalsIgnoreCase(format)) {
            byte[] bytes = reportService.exportExcel(type, fromDate, toDate);
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            ContentDisposition.attachment().filename("mr-perfect-care-" + type.toLowerCase() + "-report.xlsx").build().toString())
                    .body(bytes);
        }
        byte[] csv = reportService.exportCsv(type, fromDate, toDate);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv"))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename("mr-perfect-care-" + type.toLowerCase() + "-report.csv").build().toString())
                .body(csv);
    }

    @GetMapping("/settings")
    public ApiResponse<List<SettingDto>> getSettings() {
        return ApiResponse.ok(settingsService.getAllSettings());
    }

    @PutMapping("/settings")
    public ApiResponse<List<SettingDto>> updateSettings(
            @Valid @RequestBody UpdateSettingsRequest req,
            HttpServletRequest request
    ) {
        UserPrincipal actor = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Settings updated.",
                settingsService.updateSettings(req.settings(), actor, SecurityUtils.extractClientIp(request)));
    }

    @GetMapping("/audit-logs")
    public ApiResponse<PagedResponse<AuditLogDto>> getAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        return ApiResponse.ok(auditLogService.listAuditLogs(page, size));
    }
}
