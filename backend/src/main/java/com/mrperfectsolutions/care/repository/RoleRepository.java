package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.Role;
import com.mrperfectsolutions.care.domain.enums.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface RoleRepository extends JpaRepository<Role, UUID> {
    Optional<Role> findByName(RoleName name);
}

