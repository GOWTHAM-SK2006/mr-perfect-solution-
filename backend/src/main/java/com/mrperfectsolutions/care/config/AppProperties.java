package com.mrperfectsolutions.care.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private final Jwt jwt = new Jwt();
    private final Cookie cookie = new Cookie();
    private final Cors cors = new Cors();
    private final Bootstrap bootstrap = new Bootstrap();
    private final Cloudinary cloudinary = new Cloudinary();
    private final Storage storage = new Storage();
    private final Mail mail = new Mail();
    private final RateLimit rateLimit = new RateLimit();

    public Jwt getJwt() { return jwt; }
    public Cookie getCookie() { return cookie; }
    public Cors getCors() { return cors; }
    public Bootstrap getBootstrap() { return bootstrap; }
    public Cloudinary getCloudinary() { return cloudinary; }
    public Storage getStorage() { return storage; }
    public Mail getMail() { return mail; }
    public RateLimit getRateLimit() { return rateLimit; }

    public static class Jwt {
        private String secret;
        private long accessExpirationMs = 900_000L;
        private long refreshExpirationMs = 604_800_000L;

        public String getSecret() { return secret; }
        public void setSecret(String secret) { this.secret = secret; }
        public long getAccessExpirationMs() { return accessExpirationMs; }
        public void setAccessExpirationMs(long accessExpirationMs) { this.accessExpirationMs = accessExpirationMs; }
        public long getRefreshExpirationMs() { return refreshExpirationMs; }
        public void setRefreshExpirationMs(long refreshExpirationMs) { this.refreshExpirationMs = refreshExpirationMs; }
    }

    public static class Cookie {
        private boolean secure = false;
        private String sameSite = "Lax";

        public boolean isSecure() { return secure; }
        public void setSecure(boolean secure) { this.secure = secure; }
        public String getSameSite() { return sameSite; }
        public void setSameSite(String sameSite) { this.sameSite = sameSite; }
    }

    public static class Cors {
        private String allowedOrigins = "http://localhost:5173";

        public String getAllowedOrigins() { return allowedOrigins; }
        public void setAllowedOrigins(String allowedOrigins) { this.allowedOrigins = allowedOrigins; }
    }

    public static class Bootstrap {
        private String adminEmail;
        private String adminPassword;
        private String adminName = "System Administrator";
        private String adminMobile = "917200208420";

        public String getAdminEmail() { return adminEmail; }
        public void setAdminEmail(String adminEmail) { this.adminEmail = adminEmail; }
        public String getAdminPassword() { return adminPassword; }
        public void setAdminPassword(String adminPassword) { this.adminPassword = adminPassword; }
        public String getAdminName() { return adminName; }
        public void setAdminName(String adminName) { this.adminName = adminName; }
        public String getAdminMobile() { return adminMobile; }
        public void setAdminMobile(String adminMobile) { this.adminMobile = adminMobile; }
    }

    public static class Cloudinary {
        private String cloudName;
        private String apiKey;
        private String apiSecret;
        private String folder = "mr-perfect-care";

        public String getCloudName() { return cloudName; }
        public void setCloudName(String cloudName) { this.cloudName = cloudName; }
        public String getApiKey() { return apiKey; }
        public void setApiKey(String apiKey) { this.apiKey = apiKey; }
        public String getApiSecret() { return apiSecret; }
        public void setApiSecret(String apiSecret) { this.apiSecret = apiSecret; }
        public String getFolder() { return folder; }
        public void setFolder(String folder) { this.folder = folder; }

        public boolean isConfigured() {
            return cloudName != null && !cloudName.isBlank()
                    && apiKey != null && !apiKey.isBlank()
                    && apiSecret != null && !apiSecret.isBlank();
        }
    }

    public static class Storage {
        private String localFallbackDir = "./uploads";
        private boolean allowLocalFallback = false;

        public String getLocalFallbackDir() { return localFallbackDir; }
        public void setLocalFallbackDir(String localFallbackDir) { this.localFallbackDir = localFallbackDir; }
        public boolean isAllowLocalFallback() { return allowLocalFallback; }
        public void setAllowLocalFallback(boolean allowLocalFallback) { this.allowLocalFallback = allowLocalFallback; }
    }

    public static class Mail {
        private String from = "support@mrperfectsolutions.in";

        public String getFrom() { return from; }
        public void setFrom(String from) { this.from = from; }
    }

    public static class RateLimit {
        private int loginMaxPerMinute = 10;
        private int complaintMaxPerMinute = 10;
        private int forgotPasswordMaxPerMinute = 5;

        public int getLoginMaxPerMinute() { return loginMaxPerMinute; }
        public void setLoginMaxPerMinute(int loginMaxPerMinute) { this.loginMaxPerMinute = loginMaxPerMinute; }
        public int getComplaintMaxPerMinute() { return complaintMaxPerMinute; }
        public void setComplaintMaxPerMinute(int complaintMaxPerMinute) { this.complaintMaxPerMinute = complaintMaxPerMinute; }
        public int getForgotPasswordMaxPerMinute() { return forgotPasswordMaxPerMinute; }
        public void setForgotPasswordMaxPerMinute(int forgotPasswordMaxPerMinute) { this.forgotPasswordMaxPerMinute = forgotPasswordMaxPerMinute; }
    }
}

