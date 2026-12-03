package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.Complaint;
import com.mrperfectsolutions.care.domain.entity.WarrantyRecord;
import com.mrperfectsolutions.care.domain.enums.ComplaintStatus;
import com.mrperfectsolutions.care.dto.admin.AdminDtos.ReportSummaryRowDto;
import com.mrperfectsolutions.care.exception.BadRequestException;
import com.mrperfectsolutions.care.repository.ComplaintRepository;
import com.mrperfectsolutions.care.repository.WarrantyRecordRepository;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class ReportService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ISO_LOCAL_DATE.withZone(ZoneOffset.ofHoursMinutes(5, 30));
    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("yyyy-MM").withZone(ZoneOffset.ofHoursMinutes(5, 30));

    private final ComplaintRepository complaintRepository;
    private final WarrantyRecordRepository warrantyRecordRepository;
    private final WarrantyService warrantyService;

    public ReportService(
            ComplaintRepository complaintRepository,
            WarrantyRecordRepository warrantyRecordRepository,
            WarrantyService warrantyService
    ) {
        this.complaintRepository = complaintRepository;
        this.warrantyRecordRepository = warrantyRecordRepository;
        this.warrantyService = warrantyService;
    }

    @Transactional(readOnly = true)
    public List<ReportSummaryRowDto> generateSummaryReport(String reportType, LocalDate fromDate, LocalDate toDate) {
        Instant from = (fromDate != null ? fromDate : LocalDate.now().minusDays(90)).atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant to = (toDate != null ? toDate.plusDays(1) : LocalDate.now().plusDays(1)).atStartOfDay(ZoneOffset.UTC).toInstant();

        List<Complaint> complaints = complaintRepository.findAllInRange(from, to);

        if ("WARRANTY_SERVICE".equalsIgnoreCase(reportType)) {
            List<WarrantyRecord> records = warrantyRecordRepository.findAllByOrderByCreatedAtDesc();
            Map<String, List<WarrantyRecord>> grouped = new LinkedHashMap<>();
            for (WarrantyRecord wr : records) {
                String key = warrantyService.computeWarrantyStatus(wr.getWarrantyEndDate(), wr.getWarrantyStatus()).name();
                grouped.computeIfAbsent(key, k -> new ArrayList<>()).add(wr);
            }
            return grouped.entrySet().stream()
                    .map(e -> new ReportSummaryRowDto(e.getKey(), e.getValue().size(), 0, 0, 0))
                    .toList();
        }

        Map<String, List<Complaint>> grouped = new LinkedHashMap<>();
        for (Complaint c : complaints) {
            String key = switch (reportType.toUpperCase()) {
                case "DAILY" -> DATE_FMT.format(c.getCreatedAt());
                case "WEEKLY" -> {
                    LocalDate d = LocalDate.ofInstant(c.getCreatedAt(), ZoneOffset.ofHoursMinutes(5, 30));
                    yield d.minusDays(d.getDayOfWeek().getValue() - 1L).toString() + " (Week)";
                }
                case "MONTHLY" -> MONTH_FMT.format(c.getCreatedAt());
                case "PRODUCT_WISE" -> c.getProductNameSnapshot();
                case "TECHNICIAN_WISE" -> c.getAssignedTechnician() != null
                        ? c.getAssignedTechnician().getUser().getFullName() + " (" + c.getAssignedTechnician().getEmployeeCode() + ")"
                        : "Unassigned";
                case "RESOLUTION" -> c.getStatus().name();
                default -> c.getComplaintCategory();
            };
            grouped.computeIfAbsent(key, k -> new ArrayList<>()).add(c);
        }

        return grouped.entrySet().stream()
                .map(e -> {
                    List<Complaint> list = e.getValue();
                    long resolved = list.stream().filter(x -> x.getStatus() == ComplaintStatus.RESOLVED).count();
                    long closed = list.stream().filter(x -> x.getStatus() == ComplaintStatus.CLOSED).count();
                    long open = list.size() - resolved - closed;
                    return new ReportSummaryRowDto(e.getKey(), list.size(), open, resolved, closed);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public byte[] exportCsv(String reportType, LocalDate fromDate, LocalDate toDate) {
        Instant from = (fromDate != null ? fromDate : LocalDate.now().minusDays(90)).atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant to = (toDate != null ? toDate.plusDays(1) : LocalDate.now().plusDays(1)).atStartOfDay(ZoneOffset.UTC).toInstant();

        StringBuilder sb = new StringBuilder();
        if ("WARRANTY_SERVICE".equalsIgnoreCase(reportType)) {
            sb.append("Customer,Mobile,Product,Model,Invoice Number,Serial Number,Purchase Date,Warranty Start,Warranty End,Warranty Status\n");
            for (WarrantyRecord wr : warrantyRecordRepository.findAllByOrderByCreatedAtDesc()) {
                sb.append(csv(wr.getCustomer().getUser().getFullName())).append(',')
                        .append(csv(wr.getCustomer().getUser().getMobileNumber())).append(',')
                        .append(csv(wr.getProduct().getName())).append(',')
                        .append(csv(wr.getProduct().getModelNumber())).append(',')
                        .append(csv(wr.getInvoiceNumber())).append(',')
                        .append(csv(wr.getSerialNumber())).append(',')
                        .append(csv(String.valueOf(wr.getPurchaseDate()))).append(',')
                        .append(csv(String.valueOf(wr.getWarrantyStartDate()))).append(',')
                        .append(csv(String.valueOf(wr.getWarrantyEndDate()))).append(',')
                        .append(csv(warrantyService.computeWarrantyStatus(wr.getWarrantyEndDate(), wr.getWarrantyStatus()).name()))
                        .append('\n');
            }
            return sb.toString().getBytes(StandardCharsets.UTF_8);
        }

        sb.append("Ticket ID,Customer Name,Mobile,Product,Category,Complaint Category,Priority,Status,Technician,Created Date,Resolved Date\n");
        for (Complaint c : complaintRepository.findAllInRange(from, to)) {
            sb.append(csv(c.getTicketId())).append(',')
                    .append(csv(c.getContactName())).append(',')
                    .append(csv(c.getContactMobile())).append(',')
                    .append(csv(c.getProductNameSnapshot())).append(',')
                    .append(csv(c.getProductCategorySnapshot())).append(',')
                    .append(csv(c.getComplaintCategory())).append(',')
                    .append(csv(c.getPriority().name())).append(',')
                    .append(csv(c.getStatus().name())).append(',')
                    .append(csv(c.getAssignedTechnician() != null ? c.getAssignedTechnician().getUser().getFullName() : "Unassigned")).append(',')
                    .append(csv(DATE_FMT.format(c.getCreatedAt()))).append(',')
                    .append(csv(c.getResolvedAt() != null ? DATE_FMT.format(c.getResolvedAt()) : ""))
                    .append('\n');
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    @Transactional(readOnly = true)
    public byte[] exportExcel(String reportType, LocalDate fromDate, LocalDate toDate) {
        Instant from = (fromDate != null ? fromDate : LocalDate.now().minusDays(90)).atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant to = (toDate != null ? toDate.plusDays(1) : LocalDate.now().plusDays(1)).atStartOfDay(ZoneOffset.UTC).toInstant();

        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet summarySheet = wb.createSheet("Summary");
            Row header = summarySheet.createRow(0);
            header.createCell(0).setCellValue("Group");
            header.createCell(1).setCellValue("Total");
            header.createCell(2).setCellValue("Open");
            header.createCell(3).setCellValue("Resolved");
            header.createCell(4).setCellValue("Closed");

            List<ReportSummaryRowDto> rows = generateSummaryReport(reportType, fromDate, toDate);
            for (int i = 0; i < rows.size(); i++) {
                ReportSummaryRowDto r = rows.get(i);
                Row row = summarySheet.createRow(i + 1);
                row.createCell(0).setCellValue(r.groupKey());
                row.createCell(1).setCellValue(r.totalTickets());
                row.createCell(2).setCellValue(r.openTickets());
                row.createCell(3).setCellValue(r.resolvedTickets());
                row.createCell(4).setCellValue(r.closedTickets());
            }

            Sheet detailSheet = wb.createSheet("Tickets");
            Row dHead = detailSheet.createRow(0);
            String[] cols = {"Ticket ID", "Customer Name", "Mobile", "Product", "Category", "Priority", "Status", "Technician", "Created Date", "Resolution Notes"};
            for (int i = 0; i < cols.length; i++) dHead.createCell(i).setCellValue(cols[i]);

            List<Complaint> list = complaintRepository.findAllInRange(from, to);
            for (int i = 0; i < list.size(); i++) {
                Complaint c = list.get(i);
                Row row = detailSheet.createRow(i + 1);
                row.createCell(0).setCellValue(c.getTicketId());
                row.createCell(1).setCellValue(c.getContactName());
                row.createCell(2).setCellValue(c.getContactMobile());
                row.createCell(3).setCellValue(c.getProductNameSnapshot());
                row.createCell(4).setCellValue(c.getComplaintCategory());
                row.createCell(5).setCellValue(c.getPriority().name());
                row.createCell(6).setCellValue(c.getStatus().name());
                row.createCell(7).setCellValue(c.getAssignedTechnician() != null ? c.getAssignedTechnician().getUser().getFullName() : "Unassigned");
                row.createCell(8).setCellValue(DATE_FMT.format(c.getCreatedAt()));
                row.createCell(9).setCellValue(c.getResolutionNotes() != null ? c.getResolutionNotes() : "");
            }

            wb.write(out);
            return out.toByteArray();
        } catch (IOException ex) {
            throw new BadRequestException("Failed to generate Excel report.");
        }
    }

    private String csv(String v) {
        if (v == null || "null".equals(v)) return "\"\"";
        return "\"" + v.replace("\"", "\"\"") + "\"";
    }
}
