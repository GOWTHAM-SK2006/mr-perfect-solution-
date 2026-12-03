package com.mrperfectsolutions.care.security;

import com.mrperfectsolutions.care.domain.entity.User;
import com.mrperfectsolutions.care.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        User user;
        try {
            UUID id = UUID.fromString(identifier);
            user = userRepository.findById(id)
                    .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        } catch (IllegalArgumentException ex) {
            String trimmed = identifier == null ? "" : identifier.trim();
            String normalizedPhone = normalizePhone(trimmed);
            user = userRepository.findByEmailIgnoreCaseOrMobileNumber(trimmed.toLowerCase(), normalizedPhone)
                    .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        }
        return new UserPrincipal(user);
    }

    public UserPrincipal loadUserById(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        return new UserPrincipal(user);
    }

    public static String normalizePhone(String raw) {
        if (raw == null) return "";
        return raw.replaceAll("[\\s\\-()]", "").replaceFirst("^\\+", "");
    }
}
