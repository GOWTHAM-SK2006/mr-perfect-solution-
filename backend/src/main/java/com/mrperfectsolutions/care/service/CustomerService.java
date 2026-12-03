package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.Customer;
import com.mrperfectsolutions.care.domain.entity.CustomerProduct;
import com.mrperfectsolutions.care.domain.entity.User;
import com.mrperfectsolutions.care.domain.enums.ComplaintStatus;
import com.mrperfectsolutions.care.dto.PagedResponse;
import com.mrperfectsolutions.care.dto.customer.CustomerDtos.*;
import com.mrperfectsolutions.care.exception.ConflictException;
import com.mrperfectsolutions.care.exception.ResourceNotFoundException;
import com.mrperfectsolutions.care.repository.ComplaintRepository;
import com.mrperfectsolutions.care.repository.CustomerProductRepository;
import com.mrperfectsolutions.care.repository.CustomerRepository;
import com.mrperfectsolutions.care.repository.UserRepository;
import com.mrperfectsolutions.care.security.UserPrincipal;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class CustomerService {

    private static final Set<ComplaintStatus> RESOLVED_STATUSES = Set.of(ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED);
    private static final Set<ComplaintStatus> ACTIVE_STATUSES = Set.of(
            ComplaintStatus.NEW,
            ComplaintStatus.UNDER_REVIEW,
            ComplaintStatus.ASSIGNED,
            ComplaintStatus.SCHEDULED,
            ComplaintStatus.IN_PROGRESS,
            ComplaintStatus.WAITING_FOR_CUSTOMER,
            ComplaintStatus.WAITING_FOR_PARTS
    );

    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;
    private final ComplaintRepository complaintRepository;
    private final CustomerProductRepository customerProductRepository;
    private final AuditLogService auditLogService;

    public CustomerService(
            CustomerRepository customerRepository,
            UserRepository userRepository,
            ComplaintRepository complaintRepository,
            CustomerProductRepository customerProductRepository,
            AuditLogService auditLogService
    ) {
        this.customerRepository = customerRepository;
        this.userRepository = userRepository;
        this.complaintRepository = complaintRepository;
        this.customerProductRepository = customerProductRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public CustomerProfileDto getOwnProfile(UUID userId) {
        Customer customer = customerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found."));
        return toProfileDto(customer);
    }

    @Transactional
    public CustomerProfileDto updateOwnProfile(UUID userId, UpdateCustomerProfileRequest req) {
        Customer customer = customerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found."));
        User user = customer.getUser();
        user.setFullName(req.fullName().trim());
        userRepository.save(user);

        customer.setAddress(req.address().trim());
        customer.setCity(req.city().trim());
        customer.setState(req.state().trim());
        customer.setPinCode(req.pinCode().trim());
        customer.setAlternatePhone(req.alternatePhone() == null || req.alternatePhone().isBlank() ? null : req.alternatePhone().trim());
        Customer saved = customerRepository.save(customer);
        return toProfileDto(saved);
    }

    @Transactional(readOnly = true)
    public PagedResponse<CustomerSummaryDto> listCustomersForAdmin(String query, int page, int size) {
        return PagedResponse.from(
                customerRepository.searchCustomers(query == null ? "" : query.trim(), PageRequest.of(page, Math.min(size, 100)))
                        .map(c -> new CustomerSummaryDto(
                                c.getId(),
                                c.getUser().getId(),
                                c.getUser().getFullName(),
                                c.getUser().getEmail(),
                                c.getUser().getMobileNumber(),
                                c.getCity(),
                                c.getState(),
                                c.getPinCode(),
                                complaintRepository.countByCustomerId(c.getId()),
                                c.getCreatedAt()
                        ))
        );
    }

    @Transactional(readOnly = true)
    public CustomerDetailDto getCustomerDetailForAdmin(UUID customerId) {
        Customer c = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found."));
        List<CustomerProductDto> products = customerProductRepository.findByCustomerIdOrderByCreatedAtDesc(c.getId()).stream()
                .map(cp -> new CustomerProductDto(
                        cp.getId(),
                        cp.getProduct().getId(),
                        cp.getProduct().getName(),
                        cp.getProduct().getModelNumber(),
                        cp.getProduct().getCategory().getName(),
                        cp.getSerialNumber(),
                        cp.getInvoiceNumber(),
                        cp.getPurchaseDate(),
                        cp.getInstallationAddress(),
                        cp.getNotes()
                ))
                .toList();

        return new CustomerDetailDto(
                toProfileDto(c),
                products,
                complaintRepository.countByCustomerId(c.getId()),
                complaintRepository.countByCustomerIdAndStatusIn(c.getId(), ACTIVE_STATUSES),
                complaintRepository.countByCustomerIdAndStatusIn(c.getId(), RESOLVED_STATUSES)
        );
    }

    @Transactional
    public CustomerProfileDto adminUpdateCustomer(UUID customerId, AdminUpdateCustomerRequest req, UserPrincipal actor, String ip) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found."));
        User user = customer.getUser();

        String newEmail = req.email().trim().toLowerCase();
        String newMobile = CredentialGuard.normalizeMobile(req.mobileNumber());

        if (!user.getEmail().equalsIgnoreCase(newEmail) && userRepository.existsByEmailIgnoreCase(newEmail)) {
            throw new ConflictException("Another account already uses this email.");
        }
        if (!user.getMobileNumber().equals(newMobile) && userRepository.existsByMobileNumber(newMobile)) {
            throw new ConflictException("Another account already uses this mobile number.");
        }

        String oldSnapshot = String.format("name=%s, email=%s, mobile=%s, city=%s",
                user.getFullName(), user.getEmail(), user.getMobileNumber(), customer.getCity());

        user.setFullName(req.fullName().trim());
        user.setEmail(newEmail);
        user.setMobileNumber(newMobile);
        userRepository.save(user);

        customer.setAddress(req.address().trim());
        customer.setCity(req.city().trim());
        customer.setState(req.state().trim());
        customer.setPinCode(req.pinCode().trim());
        customer.setAlternatePhone(req.alternatePhone() == null || req.alternatePhone().isBlank() ? null : req.alternatePhone().trim());
        Customer saved = customerRepository.save(customer);

        auditLogService.log(
                actor,
                "ADMIN_UPDATE_CUSTOMER",
                "CUSTOMER",
                customer.getId().toString(),
                "Reason: " + req.auditReason().trim() + " | Previous: [" + oldSnapshot + "]",
                ip
        );

        return toProfileDto(saved);
    }

    private CustomerProfileDto toProfileDto(Customer c) {
        User u = c.getUser();
        return new CustomerProfileDto(
                c.getId(),
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getMobileNumber(),
                c.getAddress(),
                c.getCity(),
                c.getState(),
                c.getPinCode(),
                c.getAlternatePhone(),
                c.getCreatedAt()
        );
    }
}
