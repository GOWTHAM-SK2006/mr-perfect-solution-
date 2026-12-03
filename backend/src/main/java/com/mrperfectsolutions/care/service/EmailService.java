package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.config.AppProperties;
import com.mrperfectsolutions.care.domain.enums.EmailStatus;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final AppProperties appProperties;
    private final String mailHost;
    private final String mailUsername;

    public EmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            AppProperties appProperties,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${spring.mail.username:}") String mailUsername
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.appProperties = appProperties;
        this.mailHost = mailHost;
        this.mailUsername = mailUsername;
    }

    public boolean isSmtpConfigured() {
        return StringUtils.hasText(mailHost) && StringUtils.hasText(mailUsername)
                && mailSenderProvider.getIfAvailable() != null;
    }

    public EmailResult sendEmail(String to, String subject, String htmlBody) {
        if (!isSmtpConfigured()) {
            return new EmailResult(EmailStatus.NOT_CONFIGURED, "SMTP server is not configured.");
        }
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null || !StringUtils.hasText(to)) {
            return new EmailResult(EmailStatus.SKIPPED, "Recipient or mail sender unavailable.");
        }
        try {
            MimeMessage msg = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, "UTF-8");
            helper.setFrom(appProperties.getMail().getFrom());
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            sender.send(msg);
            return new EmailResult(EmailStatus.SENT, null);
        } catch (Exception ex) {
            log.warn("Failed to deliver email to {}: {}", to, ex.getMessage());
            return new EmailResult(EmailStatus.FAILED, ex.getMessage());
        }
    }

    public record EmailResult(EmailStatus status, String error) {}
}
