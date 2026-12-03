package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.User;
import com.mrperfectsolutions.care.domain.enums.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByMobileNumber(String mobileNumber);
    Optional<User> findByEmailIgnoreCaseOrMobileNumber(String email, String mobileNumber);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByMobileNumber(String mobileNumber);
    Optional<User> findByPasswordResetTokenHash(String passwordResetTokenHash);
    List<User> findByRoleNameAndActiveTrue(RoleName roleName);
    long countByRoleName(RoleName roleName);
}
