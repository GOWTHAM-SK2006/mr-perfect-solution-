package com.mrperfectsolutions.care.security;

import com.mrperfectsolutions.care.domain.entity.User;
import com.mrperfectsolutions.care.domain.enums.RoleName;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public class UserPrincipal implements UserDetails {

    private final UUID id;
    private final String email;
    private final String mobileNumber;
    private final String fullName;
    private final String passwordHash;
    private final RoleName role;
    private final boolean active;
    private final boolean mustChangePassword;

    public UserPrincipal(User user) {
        this.id = user.getId();
        this.email = user.getEmail();
        this.mobileNumber = user.getMobileNumber();
        this.fullName = user.getFullName();
        this.passwordHash = user.getPasswordHash();
        this.role = user.getRole().getName();
        this.active = user.isActive();
        this.mustChangePassword = user.isMustChangePassword();
    }

    public UUID getId() { return id; }
    public String getEmail() { return email; }
    public String getMobileNumber() { return mobileNumber; }
    public String getFullName() { return fullName; }
    public RoleName getRole() { return role; }
    public boolean isMustChangePassword() { return mustChangePassword; }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getPassword() { return passwordHash; }

    @Override
    public String getUsername() { return id.toString(); }

    @Override
    public boolean isAccountNonExpired() { return true; }

    @Override
    public boolean isAccountNonLocked() { return active; }

    @Override
    public boolean isCredentialsNonExpired() { return true; }

    @Override
    public boolean isEnabled() { return active; }
}
