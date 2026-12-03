package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.exception.BadRequestException;

import java.util.regex.Pattern;

/**
 * Prevents customers or staff from accidentally submitting CCTV/DVR/NVR administrator
 * passwords or surveillance login credentials in complaint text or notes.
 */
public final class CredentialGuard {

    private static final Pattern SURVEILLANCE_CREDENTIAL_PATTERN = Pattern.compile(
            "(?i)\\b(dvr|nvr|cctv|camera|hikvision|cp\\s*plus|dahua|admin)\\s*(user(name)?|login|pass(word)?|pin|pwd)\\s*[:=]\\s*\\S+"
    );

    private CredentialGuard() {}

    public static void assertNoSurveillanceCredentials(String... fields) {
        if (fields == null) return;
        for (String field : fields) {
            if (field != null && SURVEILLANCE_CREDENTIAL_PATTERN.matcher(field).find()) {
                throw new BadRequestException(
                        "For your security, do not include CCTV, DVR, NVR, or camera administrator passwords in descriptions or messages."
                );
            }
        }
    }

    public static String normalizeMobile(String raw) {
        if (raw == null) return "";
        return raw.replaceAll("[\\s\\-()]+", "").trim();
    }
}

