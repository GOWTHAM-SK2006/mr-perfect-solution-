package com.mrperfectsolutions.care;

import com.mrperfectsolutions.care.config.AppProperties;
import com.mrperfectsolutions.care.config.RailwayDatabaseEnvironmentPostProcessor;
import com.mrperfectsolutions.care.domain.enums.AttachmentType;
import com.mrperfectsolutions.care.domain.enums.WarrantyStatus;
import com.mrperfectsolutions.care.exception.BadRequestException;
import com.mrperfectsolutions.care.service.CredentialGuard;
import com.mrperfectsolutions.care.service.StorageService;
import com.mrperfectsolutions.care.service.WarrantyService;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.MapPropertySource;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockMultipartFile;

import java.time.LocalDate;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CredentialGuardAndWarrantyUnitTest {

    @Test
    void rejectsSurveillancePasswordsInDescription() {
        assertThatThrownBy(() -> CredentialGuard.assertNoSurveillanceCredentials("DVR password: admin123"))
                .isInstanceOf(BadRequestException.class);
        CredentialGuard.assertNoSurveillanceCredentials("Camera offline since morning at main gate");
    }

    @Test
    void validatesAttachmentFileTypesAndSizes() {
        AppProperties props = new AppProperties();
        StorageService storageService = new StorageService(props);

        MockMultipartFile badExt = new MockMultipartFile("file", "malware.exe", "application/octet-stream", new byte[]{1, 2});
        assertThatThrownBy(() -> storageService.validateFile(badExt, AttachmentType.INVOICE))
                .isInstanceOf(BadRequestException.class);

        MockMultipartFile validPdf = new MockMultipartFile("file", "invoice.pdf", "application/pdf", "%PDF-1.4 test".getBytes());
        storageService.validateFile(validPdf, AttachmentType.INVOICE);

        MockMultipartFile pdfAsPhoto = new MockMultipartFile("file", "invoice.pdf", "application/pdf", "%PDF-1.4".getBytes());
        assertThatThrownBy(() -> storageService.validateFile(pdfAsPhoto, AttachmentType.PRODUCT_PHOTO))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void computesWarrantyStatusFromActualDates() {
        WarrantyService ws = new WarrantyService(null, null, null, null, null);
        LocalDate today = LocalDate.now();
        assertThat(ws.computeWarrantyStatus(today.plusDays(120), null)).isEqualTo(WarrantyStatus.ACTIVE);
        assertThat(ws.computeWarrantyStatus(today.plusDays(15), null)).isEqualTo(WarrantyStatus.EXPIRING_SOON);
        assertThat(ws.computeWarrantyStatus(today.minusDays(1), null)).isEqualTo(WarrantyStatus.EXPIRED);
        assertThat(ws.computeWarrantyStatus(null, WarrantyStatus.UNKNOWN)).isEqualTo(WarrantyStatus.UNKNOWN);
    }

    @Test
    void parsesRailwayPostgresUriIntoSpringDatasourceProperties() {
        MockEnvironment env = new MockEnvironment();
        env.getPropertySources().addFirst(new MapPropertySource("test", Map.of(
                "DATABASE_URL", "postgresql://postgres:secretPass@pg.railway.internal:5432/railway"
        )));
        new RailwayDatabaseEnvironmentPostProcessor().postProcessEnvironment(env, new SpringApplication());
        assertThat(env.getProperty("spring.datasource.url")).isEqualTo("jdbc:postgresql://pg.railway.internal:5432/railway");
        assertThat(env.getProperty("spring.datasource.username")).isEqualTo("postgres");
        assertThat(env.getProperty("spring.datasource.password")).isEqualTo("secretPass");
    }
}
