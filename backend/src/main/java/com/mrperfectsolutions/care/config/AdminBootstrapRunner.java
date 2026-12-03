package com.mrperfectsolutions.care.config;

import com.mrperfectsolutions.care.domain.entity.Role;
import com.mrperfectsolutions.care.domain.entity.User;
import com.mrperfectsolutions.care.domain.enums.RoleName;
import com.mrperfectsolutions.care.repository.RoleRepository;
import com.mrperfectsolutions.care.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Component
public class AdminBootstrapRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties appProperties;

    public AdminBootstrapRunner(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            AppProperties appProperties
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.appProperties = appProperties;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.countByRoleName(RoleName.ADMIN) > 0) {
            return;
        }

        String adminEmail = appProperties.getBootstrap().getAdminEmail();
        String adminPassword = appProperties.getBootstrap().getAdminPassword();
        if (!StringUtils.hasText(adminEmail) || !StringUtils.hasText(adminPassword)) {
            log.warn("No ADMIN user exists and ADMIN_INITIAL_EMAIL / ADMIN_INITIAL_PASSWORD are not both configured. Admin bootstrap skipped.");
            return;
        }

        Role adminRole = roleRepository.findByName(RoleName.ADMIN)
                .orElseThrow(() -> new IllegalStateException("ADMIN role missing from database"));

        User admin = new User();
        admin.setEmail(adminEmail.trim().toLowerCase());
        admin.setMobileNumber(appProperties.getBootstrap().getAdminMobile().trim());
        admin.setFullName(appProperties.getBootstrap().getAdminName().trim());
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));
        admin.setRole(adminRole);
        admin.setActive(true);
        admin.setMustChangePassword(true);
        userRepository.save(admin);

        log.info("Bootstrapped initial ADMIN account ({}) with forced password change on first login.", admin.getEmail());
    }
}
