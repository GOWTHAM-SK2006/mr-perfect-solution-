package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.Customer;
import com.mrperfectsolutions.care.domain.entity.CustomerProduct;
import com.mrperfectsolutions.care.domain.entity.Product;
import com.mrperfectsolutions.care.domain.entity.WarrantyRecord;
import com.mrperfectsolutions.care.domain.enums.WarrantyStatus;
import com.mrperfectsolutions.care.dto.warranty.WarrantyDtos.*;
import com.mrperfectsolutions.care.exception.ResourceNotFoundException;
import com.mrperfectsolutions.care.repository.CustomerProductRepository;
import com.mrperfectsolutions.care.repository.CustomerRepository;
import com.mrperfectsolutions.care.repository.ProductRepository;
import com.mrperfectsolutions.care.repository.WarrantyRecordRepository;
import com.mrperfectsolutions.care.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class WarrantyService {

    private final WarrantyRecordRepository warrantyRecordRepository;
    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;
    private final CustomerProductRepository customerProductRepository;
    private final AuditLogService auditLogService;

    public WarrantyService(
            WarrantyRecordRepository warrantyRecordRepository,
            CustomerRepository customerRepository,
            ProductRepository productRepository,
            CustomerProductRepository customerProductRepository,
            AuditLogService auditLogService
    ) {
        this.warrantyRecordRepository = warrantyRecordRepository;
        this.customerRepository = customerRepository;
        this.productRepository = productRepository;
        this.customerProductRepository = customerProductRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<WarrantyRecordDto> listAllWarranties() {
        return warrantyRecordRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WarrantyRecordDto> listCustomerWarranties(UUID userId) {
        Customer c = customerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found."));
        return warrantyRecordRepository.findByCustomerIdOrderByCreatedAtDesc(c.getId()).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WarrantyRecordDto> listExpiringSoon(int days) {
        LocalDate today = LocalDate.now();
        return warrantyRecordRepository.findByWarrantyEndDateBetweenOrderByWarrantyEndDateAsc(today, today.plusDays(days))
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public WarrantyRecordDto createWarranty(CreateWarrantyRequest req, UserPrincipal actor, String ip) {
        Customer customer = customerRepository.findById(req.customerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found."));
        Product product = productRepository.findById(req.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));

        CustomerProduct cp = new CustomerProduct();
        cp.setCustomer(customer);
        cp.setProduct(product);
        cp.setInvoiceNumber(trimOrNull(req.invoiceNumber()));
        cp.setSerialNumber(trimOrNull(req.serialNumber()));
        cp.setPurchaseDate(req.purchaseDate());
        cp.setInstallationAddress(trimOrNull(req.installationAddress()));
        cp.setNotes(trimOrNull(req.notes()));
        CustomerProduct savedCp = customerProductRepository.save(cp);

        WarrantyRecord wr = new WarrantyRecord();
        wr.setCustomerProduct(savedCp);
        wr.setCustomer(customer);
        wr.setProduct(product);
        wr.setInvoiceNumber(trimOrNull(req.invoiceNumber()));
        wr.setSerialNumber(trimOrNull(req.serialNumber()));
        wr.setPurchaseDate(req.purchaseDate());

        LocalDate start = req.warrantyStartDate() != null ? req.warrantyStartDate() : req.purchaseDate();
        Integer months = req.warrantyMonths() != null ? req.warrantyMonths() : product.getDefaultWarrantyMonths();
        LocalDate end = req.warrantyEndDate();
        if (end == null && start != null && months != null && months > 0) {
            end = start.plusMonths(months);
        }

        wr.setWarrantyStartDate(start);
        wr.setWarrantyEndDate(end);
        wr.setWarrantyMonths(months);
        wr.setWarrantyStatus(computeWarrantyStatus(end, req.warrantyStatus()));
        wr.setNotes(trimOrNull(req.notes()));
        WarrantyRecord saved = warrantyRecordRepository.save(wr);

        auditLogService.log(actor, "CREATE_WARRANTY", "WARRANTY_RECORD", saved.getId().toString(),
                "Created warranty record for customer " + customer.getUser().getFullName() + " / product " + product.getName(), ip);
        return toDto(saved);
    }

    @Transactional
    public WarrantyRecordDto updateWarranty(UUID id, UpdateWarrantyRequest req, UserPrincipal actor, String ip) {
        WarrantyRecord wr = warrantyRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Warranty record not found."));
        wr.setInvoiceNumber(trimOrNull(req.invoiceNumber()));
        wr.setSerialNumber(trimOrNull(req.serialNumber()));
        wr.setPurchaseDate(req.purchaseDate());
        LocalDate start = req.warrantyStartDate() != null ? req.warrantyStartDate() : req.purchaseDate();
        LocalDate end = req.warrantyEndDate();
        if (end == null && start != null && req.warrantyMonths() != null && req.warrantyMonths() > 0) {
            end = start.plusMonths(req.warrantyMonths());
        }
        wr.setWarrantyStartDate(start);
        wr.setWarrantyEndDate(end);
        wr.setWarrantyMonths(req.warrantyMonths());
        wr.setWarrantyStatus(computeWarrantyStatus(end, req.warrantyStatus()));
        wr.setNotes(trimOrNull(req.notes()));
        WarrantyRecord saved = warrantyRecordRepository.save(wr);

        auditLogService.log(actor, "UPDATE_WARRANTY", "WARRANTY_RECORD", saved.getId().toString(),
                "Updated warranty record (" + saved.getWarrantyStatus() + ")", ip);
        return toDto(saved);
    }

    public WarrantyStatus computeWarrantyStatus(LocalDate endDate, WarrantyStatus fallback) {
        if (endDate == null) {
            return fallback != null ? fallback : WarrantyStatus.UNKNOWN;
        }
        LocalDate today = LocalDate.now();
        if (endDate.isBefore(today)) {
            return WarrantyStatus.EXPIRED;
        }
        if (!endDate.isAfter(today.plusDays(30))) {
            return WarrantyStatus.EXPIRING_SOON;
        }
        return WarrantyStatus.ACTIVE;
    }

    private WarrantyRecordDto toDto(WarrantyRecord wr) {
        WarrantyStatus effectiveStatus = computeWarrantyStatus(wr.getWarrantyEndDate(), wr.getWarrantyStatus());
        long daysRemaining = wr.getWarrantyEndDate() != null
                ? ChronoUnit.DAYS.between(LocalDate.now(), wr.getWarrantyEndDate())
                : 0L;
        return new WarrantyRecordDto(
                wr.getId(),
                wr.getCustomer().getId(),
                wr.getCustomer().getUser().getFullName(),
                wr.getCustomer().getUser().getMobileNumber(),
                wr.getProduct().getId(),
                wr.getProduct().getName(),
                wr.getProduct().getModelNumber(),
                wr.getInvoiceNumber(),
                wr.getSerialNumber(),
                wr.getPurchaseDate(),
                wr.getWarrantyStartDate(),
                wr.getWarrantyEndDate(),
                wr.getWarrantyMonths(),
                effectiveStatus,
                daysRemaining,
                wr.getNotes(),
                wr.getCreatedAt()
        );
    }

    private String trimOrNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
