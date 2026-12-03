package com.mrperfectsolutions.care.controller;

import com.mrperfectsolutions.care.domain.entity.ComplaintAttachment;
import com.mrperfectsolutions.care.security.SecurityUtils;
import com.mrperfectsolutions.care.security.UserPrincipal;
import com.mrperfectsolutions.care.service.ComplaintService;
import com.mrperfectsolutions.care.service.StorageService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/attachments")
@Tag(name = "Private Attachments")
public class AttachmentController {

    private final ComplaintService complaintService;
    private final StorageService storageService;

    public AttachmentController(ComplaintService complaintService, StorageService storageService) {
        this.complaintService = complaintService;
        this.storageService = storageService;
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> downloadAttachment(@PathVariable UUID id) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        ComplaintAttachment att = complaintService.getAuthorizedAttachment(id, principal);
        byte[] data = storageService.loadBytes(att);

        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(att.getContentType());
        } catch (Exception e) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(att.getFileName()).build().toString())
                .body(data);
    }
}
