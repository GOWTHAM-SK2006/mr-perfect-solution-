package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.AdminSetting;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AdminSettingRepository extends JpaRepository<AdminSetting, UUID> {
    Optional<AdminSetting> findBySettingKey(String settingKey);
    List<AdminSetting> findByIsPublicTrueOrderByCategoryAscSettingKeyAsc();
    List<AdminSetting> findAllByOrderByCategoryAscSettingKeyAsc();
}
