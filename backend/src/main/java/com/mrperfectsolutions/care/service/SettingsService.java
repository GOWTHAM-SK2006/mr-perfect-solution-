package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.AdminSetting;
import com.mrperfectsolutions.care.domain.entity.User;
import com.mrperfectsolutions.care.dto.admin.AdminDtos.SettingDto;
import com.mrperfectsolutions.care.repository.AdminSettingRepository;
import com.mrperfectsolutions.care.repository.UserRepository;
import com.mrperfectsolutions.care.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class SettingsService {

    private final AdminSettingRepository settingRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public SettingsService(
            AdminSettingRepository settingRepository,
            UserRepository userRepository,
            AuditLogService auditLogService
    ) {
        this.settingRepository = settingRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public Map<String, String> getPublicSettings() {
        Map<String, String> map = new LinkedHashMap<>();
        for (AdminSetting s : settingRepository.findByIsPublicTrueOrderByCategoryAscSettingKeyAsc()) {
            map.put(s.getSettingKey(), s.getSettingValue());
        }
        return map;
    }

    @Transactional(readOnly = true)
    public List<SettingDto> getAllSettings() {
        return settingRepository.findAllByOrderByCategoryAscSettingKeyAsc().stream()
                .map(s -> new SettingDto(
                        s.getId(),
                        s.getSettingKey(),
                        s.getSettingValue(),
                        s.getCategory(),
                        s.getDescription(),
                        s.isPublic(),
                        s.getUpdatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public int getSlaPendingHours() {
        return settingRepository.findBySettingKey("sla_pending_hours")
                .map(s -> {
                    try {
                        return Math.max(1, Integer.parseInt(s.getSettingValue().trim()));
                    } catch (NumberFormatException e) {
                        return 24;
                    }
                })
                .orElse(24);
    }

    @Transactional
    public List<SettingDto> updateSettings(Map<String, String> updates, UserPrincipal actor, String ipAddress) {
        User actorUser = userRepository.findById(actor.getId()).orElse(null);
        StringBuilder auditDetails = new StringBuilder();

        if (updates != null) {
            for (Map.Entry<String, String> entry : updates.entrySet()) {
                String key = entry.getKey();
                if (key == null || key.isBlank()) continue;
                String value = entry.getValue() == null ? "" : entry.getValue().trim();

                AdminSetting setting = settingRepository.findBySettingKey(key.trim()).orElseGet(() -> {
                    AdminSetting created = new AdminSetting();
                    created.setSettingKey(key.trim());
                    created.setCategory("CUSTOM");
                    created.setPublic(false);
                    return created;
                });
                setting.setSettingValue(value);
                setting.setUpdatedByUser(actorUser);
                settingRepository.save(setting);
                if (!auditDetails.isEmpty()) auditDetails.append(", ");
                auditDetails.append(key);
            }
        }

        auditLogService.log(actor, "UPDATE_SETTINGS", "ADMIN_SETTING", "SETTINGS",
                "Updated setting keys: " + auditDetails, ipAddress);
        return getAllSettings();
    }
}
