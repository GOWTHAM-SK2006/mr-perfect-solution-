package com.mrperfectsolutions.care;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MrPerfectCareIntegrationTest {

    @TestConfiguration
    static class CleanFlywayConfig {
        @Bean
        FlywayMigrationStrategy cleanMigrateStrategy() {
            return flyway -> {
                flyway.clean();
                flyway.migrate();
            };
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullEndToEndSupportWorkflowAndSecurityIsolation() throws Exception {
        // 1. Public endpoints: company settings & seeded product catalogue
        MvcResult publicSettingsRes = mockMvc.perform(get("/api/public/settings"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode settings = objectMapper.readTree(publicSettingsRes.getResponse().getContentAsString()).path("data");
        assertThat(settings.path("chennai_office_phone").asText()).isEqualTo("+91 7200208420");
        assertThat(settings.path("hyderabad_office_phone").asText()).isEqualTo("+91 8500053232");

        MvcResult productsRes = mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode products = objectMapper.readTree(productsRes.getResponse().getContentAsString()).path("data");
        assertThat(products.size()).isGreaterThanOrEqualTo(12);
        String firstProductId = products.get(0).path("id").asText();

        // 2. Unauthenticated & invalid token blocked
        mockMvc.perform(get("/api/admin/dashboard")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/customer/complaints").header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized());

        // 3. Initial Admin bootstrap forces password change on first login
        String adminLoginJson = objectMapper.writeValueAsString(Map.of(
                "identifier", "admin-test@mrperfectsolutions.in",
                "password", "InitialAdminTest@2026!"
        ));
        MvcResult adminLoginRes = mockMvc.perform(post("/api/auth/login?portal=ADMIN")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(adminLoginJson))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode adminLoginData = objectMapper.readTree(adminLoginRes.getResponse().getContentAsString()).path("data");
        assertThat(adminLoginData.path("user").path("mustChangePassword").asBoolean()).isTrue();
        String tempAdminToken = adminLoginData.path("accessToken").asText();

        mockMvc.perform(get("/api/admin/dashboard").header("Authorization", "Bearer " + tempAdminToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PASSWORD_CHANGE_REQUIRED"));

        String changePwdJson = objectMapper.writeValueAsString(Map.of(
                "currentPassword", "InitialAdminTest@2026!",
                "newPassword", "StrongAdminPass@2026!",
                "confirmPassword", "StrongAdminPass@2026!"
        ));
        MvcResult changedRes = mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + tempAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(changePwdJson))
                .andExpect(status().isOk())
                .andReturn();
        String adminToken = objectMapper.readTree(changedRes.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        mockMvc.perform(get("/api/admin/dashboard").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 4. Register Customer A and Customer B
        String suffix = String.valueOf(System.currentTimeMillis() % 100000);
        String custAEmail = "customera_" + suffix + "@example.com";
        String custAMobile = "98765" + String.format("%05d", System.currentTimeMillis() % 100000);

        String regA = objectMapper.writeValueAsString(Map.of(
                "fullName", "Ramesh Kumar",
                "mobileNumber", custAMobile,
                "email", custAEmail,
                "password", "CustomerPass@123",
                "confirmPassword", "CustomerPass@123",
                "address", "12 Velachery Road",
                "city", "Chennai",
                "state", "Tamil Nadu",
                "pinCode", "600100"
        ));
        MvcResult regARes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(regA))
                .andExpect(status().isCreated())
                .andReturn();
        String custAToken = objectMapper.readTree(regARes.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // Verify mobile number login works too
        String mobileLogin = objectMapper.writeValueAsString(Map.of(
                "identifier", custAMobile,
                "password", "CustomerPass@123"
        ));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mobileLogin))
                .andExpect(status().isOk());

        String custBMobile = "98764" + String.format("%05d", System.currentTimeMillis() % 100000);
        String regB = objectMapper.writeValueAsString(Map.of(
                "fullName", "Suresh Reddy",
                "mobileNumber", custBMobile,
                "email", "customerb_" + suffix + "@example.com",
                "password", "CustomerPass@123",
                "confirmPassword", "CustomerPass@123",
                "address", "Plot 44 Vanasthalipuram",
                "city", "Hyderabad",
                "state", "Telangana",
                "pinCode", "500070"
        ));
        MvcResult regBRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(regB))
                .andExpect(status().isCreated())
                .andReturn();
        String custBToken = objectMapper.readTree(regBRes.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // Customer blocked from Admin portal
        mockMvc.perform(get("/api/admin/complaints").header("Authorization", "Bearer " + custAToken))
                .andExpect(status().isForbidden());

        // 5. Customer A submits multipart complaint with invoice & product photo
        String complaintPayload = objectMapper.writeValueAsString(Map.ofEntries(
                Map.entry("contactName", "Ramesh Kumar"),
                Map.entry("contactMobile", custAMobile),
                Map.entry("contactEmail", custAEmail),
                Map.entry("serviceLocation", "Medavakkam, Chennai"),
                Map.entry("installationAddress", "12 Velachery Road, Medavakkam, Chennai"),
                Map.entry("productId", firstProductId),
                Map.entry("serialNumber", "SN-CP-998877"),
                Map.entry("purchaseDate", LocalDate.now().minusMonths(2).toString()),
                Map.entry("invoiceNumber", "MPS-INV-2026-019"),
                Map.entry("declaredWarrantyStatus", "Under Warranty"),
                Map.entry("complaintCategory", "Camera Not Working"),
                Map.entry("title", "Front gate IP camera showing no video"),
                Map.entry("description", "Main entrance camera stopped showing live video after power outage."),
                Map.entry("priority", "HIGH"),
                Map.entry("preferredServiceDate", LocalDate.now().plusDays(1).toString()),
                Map.entry("preferredContactMethod", "PHONE"),
                Map.entry("idempotencyKey", "idem-" + suffix)
        ));

        MockMultipartFile complaintPart = new MockMultipartFile(
                "complaint", "", MediaType.APPLICATION_JSON_VALUE, complaintPayload.getBytes(StandardCharsets.UTF_8)
        );
        MockMultipartFile invoicePart = new MockMultipartFile(
                "invoices", "invoice.pdf", MediaType.APPLICATION_PDF_VALUE, "%PDF-1.4 invoice content".getBytes()
        );
        MockMultipartFile photoPart = new MockMultipartFile(
                "photos", "camera.png", MediaType.IMAGE_PNG_VALUE, new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47}
        );

        MvcResult createRes = mockMvc.perform(multipart("/api/customer/complaints")
                        .file(complaintPart)
                        .file(invoicePart)
                        .file(photoPart)
                        .header("Authorization", "Bearer " + custAToken))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode created = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data");
        String complaintId = created.path("id").asText();
        String ticketId = created.path("ticketId").asText();
        assertThat(ticketId).matches("^MPS-\\d{4}-\\d{5}$");
        assertThat(created.path("attachments").size()).isEqualTo(2);
        String attachmentId = created.path("attachments").get(0).path("id").asText();

        // Customer B CANNOT view Customer A's ticket or attachments
        mockMvc.perform(get("/api/customer/complaints/" + complaintId).header("Authorization", "Bearer " + custBToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/attachments/" + attachmentId + "/download").header("Authorization", "Bearer " + custBToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/attachments/" + attachmentId + "/download").header("Authorization", "Bearer " + custAToken))
                .andExpect(status().isOk());

        // 6. Admin sees ticket immediately, creates technician, assigns, schedules, replies, resolves, exports reports
        mockMvc.perform(get("/api/admin/complaints?query=" + ticketId).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].ticketId").value(ticketId));

        String createTechJson = objectMapper.writeValueAsString(Map.of(
                "fullName", "Arjun Technician",
                "email", "arjun_" + suffix + "@mrperfectsolutions.in",
                "mobileNumber", "99400" + String.format("%05d", System.currentTimeMillis() % 100000),
                "initialPassword", "TechPass@123",
                "employeeCode", "TECH-" + suffix,
                "specialization", "IP Cameras & NVR",
                "serviceZone", "Chennai South"
        ));
        MvcResult techRes = mockMvc.perform(post("/api/admin/technicians")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createTechJson))
                .andExpect(status().isCreated())
                .andReturn();
        String technicianId = objectMapper.readTree(techRes.getResponse().getContentAsString())
                .path("data").path("id").asText();

        mockMvc.perform(post("/api/admin/complaints/" + complaintId + "/assign")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("technicianId", technicianId, "notes", "Check PoE port 4"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ASSIGNED"));

        // 7. Technician logs in, accepts job, uploads service photo, and marks resolved
        MvcResult techLoginRes = mockMvc.perform(post("/api/auth/login?portal=TECHNICIAN")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", "arjun_" + suffix + "@mrperfectsolutions.in",
                                "password", "TechPass@123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String techToken = objectMapper.readTree(techLoginRes.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        MvcResult assignmentsRes = mockMvc.perform(get("/api/technician/assignments")
                        .header("Authorization", "Bearer " + techToken))
                .andExpect(status().isOk())
                .andReturn();
        String assignmentId = objectMapper.readTree(assignmentsRes.getResponse().getContentAsString())
                .path("data").get(0).path("assignmentId").asText();

        mockMvc.perform(post("/api/technician/assignments/" + assignmentId + "/accept")
                        .header("Authorization", "Bearer " + techToken))
                .andExpect(status().isOk());

        MockMultipartFile servicePhoto = new MockMultipartFile(
                "file", "fixed.jpg", MediaType.IMAGE_JPEG_VALUE, new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF}
        );
        mockMvc.perform(multipart("/api/technician/assignments/" + assignmentId + "/attachments")
                        .file(servicePhoto)
                        .header("Authorization", "Bearer " + techToken))
                .andExpect(status().isOk());

        // Attempting RESOLVED without repair details fails
        mockMvc.perform(patch("/api/technician/assignments/" + assignmentId + "/status")
                        .header("Authorization", "Bearer " + techToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "RESOLVED"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/technician/assignments/" + assignmentId + "/status")
                        .header("Authorization", "Bearer " + techToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "RESOLVED",
                                "serviceNotes", "Replaced RJ45 connector",
                                "repairDetails", "Replaced damaged PoE patch cable and verified camera feed on NVR."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.complaintStatus").value("RESOLVED"));

        // 8. Admin exports CSV & Excel reports
        mockMvc.perform(get("/api/admin/reports/export?type=MONTHLY&format=csv")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", org.hamcrest.Matchers.containsString("text/csv")));

        mockMvc.perform(get("/api/admin/reports/export?type=MONTHLY&format=xlsx")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", org.hamcrest.Matchers.containsString("spreadsheetml")));
    }
}
