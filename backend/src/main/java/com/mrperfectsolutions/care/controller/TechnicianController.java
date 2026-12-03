package com.mrperfectsolutions.care.controller;

import com.mrperfectsolutions.care.dto.ApiResponse;
import com.mrperfectsolutions.care.dto.complaint.ComplaintDtos.AttachmentDto;
import com.mrperfectsolutions.care.dto.complaint.ComplaintDtos.ComplaintDetailDto;
import com.mrperfectsolutions.care.dto.technician.TechnicianDtos.*;
import com.mrperfectsolutions.care.security.SecurityUtils;
import com.mrperfectsolutions.care.security.UserPrincipal;
import com.mrperfectsolutions.care.service.ComplaintService;
import com.mrperfectsolutions.care.service.TechnicianService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/technician")
@Tag(name = "Technician Portal")
public class TechnicianController {

    private final TechnicianService technicianService;
    private final ComplaintService complaintService;

    public TechnicianController(TechnicianService technicianService, ComplaintService complaintService) {
        this.technicianService = technicianService;
        this.complaintService = complaintService;
    }

    @GetMapping("/assignments")
    public ApiResponse<List<TechnicianAssignmentDto>> listAssignments() {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok(technicianService.getOwnAssignments(principal.getId()));
    }

    @GetMapping("/assignments/{id}")
    public ApiResponse<ComplaintDetailDto> getAssignmentDetail(@PathVariable UUID id) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        var assignment = technicianService.requireOwnedAssignment(principal.getId(), id);
        return ApiResponse.ok(complaintService.getTechnicianComplaintDetail(principal.getId(), assignment.getComplaint().getId()));
    }

    @PostMapping("/assignments/{id}/accept")
    public ApiResponse<TechnicianAssignmentDto> acceptJob(@PathVariable UUID id) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Assignment accepted.", technicianService.acceptAssignment(principal.getId(), id));
    }

    @PatchMapping("/assignments/{id}/status")
    public ApiResponse<TechnicianAssignmentDto> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody TechnicianStatusUpdateRequest req
    ) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Work status updated.", technicianService.updateWorkStatus(principal.getId(), id, req));
    }

    @PostMapping("/assignments/{id}/notes")
    public ApiResponse<TechnicianAssignmentDto> addNote(
            @PathVariable UUID id,
            @Valid @RequestBody TechnicianNoteRequest req
    ) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Service note added.", technicianService.addServiceNote(principal.getId(), id, req));
    }

    @PostMapping("/assignments/{id}/attachments")
    public ApiResponse<AttachmentDto> uploadServicePhoto(
            @PathVariable UUID id,
            @RequestParam("file") MultipartFile file
    ) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok("Service photograph uploaded.", technicianService.uploadServicePhoto(principal.getId(), id, file));
    }
}
