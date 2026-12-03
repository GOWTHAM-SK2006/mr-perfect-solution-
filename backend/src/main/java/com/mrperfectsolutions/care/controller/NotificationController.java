package com.mrperfectsolutions.care.controller;

import com.mrperfectsolutions.care.dto.ApiResponse;
import com.mrperfectsolutions.care.dto.PagedResponse;
import com.mrperfectsolutions.care.dto.admin.AdminDtos.NotificationDto;
import com.mrperfectsolutions.care.security.SecurityUtils;
import com.mrperfectsolutions.care.security.UserPrincipal;
import com.mrperfectsolutions.care.service.NotificationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
@Tag(name = "Notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ApiResponse<PagedResponse<NotificationDto>> listNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok(notificationService.getUserNotifications(principal.getId(), page, size));
    }

    @GetMapping("/unread-count")
    public ApiResponse<Map<String, Long>> unreadCount() {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        return ApiResponse.ok(Map.of("unreadCount", notificationService.getUnreadCount(principal.getId())));
    }

    @PatchMapping("/{id}/read")
    public ApiResponse<Void> markRead(@PathVariable UUID id) {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        notificationService.markAsRead(id, principal.getId());
        return ApiResponse.ok("Notification marked as read.", null);
    }

    @PostMapping("/read-all")
    public ApiResponse<Map<String, Integer>> markAllRead() {
        UserPrincipal principal = SecurityUtils.requirePrincipal();
        int count = notificationService.markAllRead(principal.getId());
        return ApiResponse.ok(Map.of("markedRead", count));
    }
}
