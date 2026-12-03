package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.Product;
import com.mrperfectsolutions.care.domain.entity.ProductCategory;
import com.mrperfectsolutions.care.dto.product.ProductDtos.*;
import com.mrperfectsolutions.care.exception.ConflictException;
import com.mrperfectsolutions.care.exception.ResourceNotFoundException;
import com.mrperfectsolutions.care.repository.ProductCategoryRepository;
import com.mrperfectsolutions.care.repository.ProductRepository;
import com.mrperfectsolutions.care.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductCategoryRepository categoryRepository;
    private final AuditLogService auditLogService;

    public ProductService(
            ProductRepository productRepository,
            ProductCategoryRepository categoryRepository,
            AuditLogService auditLogService
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<ProductCategoryDto> listActiveCategories() {
        return categoryRepository.findByActiveTrueOrderByDisplayOrderAscNameAsc().stream()
                .map(this::toCategoryDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductCategoryDto> listAllCategories() {
        return categoryRepository.findAllByOrderByDisplayOrderAscNameAsc().stream()
                .map(this::toCategoryDto)
                .toList();
    }

    @Transactional
    public ProductCategoryDto createCategory(ProductCategoryRequest req, UserPrincipal actor, String ip) {
        String name = req.name().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Category already exists: " + name);
        }
        String slug = toSlug(name);
        if (categoryRepository.existsBySlug(slug)) {
            slug = slug + "-" + UUID.randomUUID().toString().substring(0, 6);
        }
        ProductCategory cat = new ProductCategory();
        cat.setName(name);
        cat.setSlug(slug);
        cat.setDescription(req.description());
        cat.setDisplayOrder(req.displayOrder());
        cat.setActive(req.active());
        ProductCategory saved = categoryRepository.save(cat);
        auditLogService.log(actor, "CREATE_CATEGORY", "PRODUCT_CATEGORY", saved.getId().toString(), "Created category: " + saved.getName(), ip);
        return toCategoryDto(saved);
    }

    @Transactional
    public ProductCategoryDto updateCategory(UUID id, ProductCategoryRequest req, UserPrincipal actor, String ip) {
        ProductCategory cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product category not found."));
        cat.setName(req.name().trim());
        cat.setDescription(req.description());
        cat.setDisplayOrder(req.displayOrder());
        cat.setActive(req.active());
        ProductCategory saved = categoryRepository.save(cat);
        auditLogService.log(actor, "UPDATE_CATEGORY", "PRODUCT_CATEGORY", saved.getId().toString(), "Updated category: " + saved.getName(), ip);
        return toCategoryDto(saved);
    }

    @Transactional(readOnly = true)
    public List<ProductDto> listActiveProducts(UUID categoryId) {
        List<Product> list = categoryId != null
                ? productRepository.findByCategoryIdAndActiveTrueOrderByNameAsc(categoryId)
                : productRepository.findByActiveTrueOrderByNameAsc();
        return list.stream().map(this::toProductDto).toList();
    }

    @Transactional(readOnly = true)
    public List<ProductDto> listAllProducts() {
        return productRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toProductDto)
                .toList();
    }

    @Transactional
    public ProductDto createProduct(ProductRequest req, UserPrincipal actor, String ip) {
        ProductCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Selected category does not exist."));
        Product p = new Product();
        applyProductFields(p, category, req);
        Product saved = productRepository.save(p);
        auditLogService.log(actor, "CREATE_PRODUCT", "PRODUCT", saved.getId().toString(), "Added product: " + saved.getName(), ip);
        return toProductDto(saved);
    }

    @Transactional
    public ProductDto updateProduct(UUID id, ProductRequest req, UserPrincipal actor, String ip) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        ProductCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Selected category does not exist."));
        applyProductFields(p, category, req);
        Product saved = productRepository.save(p);
        auditLogService.log(actor, "UPDATE_PRODUCT", "PRODUCT", saved.getId().toString(), "Updated product: " + saved.getName(), ip);
        return toProductDto(saved);
    }

    @Transactional
    public void deactivateProduct(UUID id, UserPrincipal actor, String ip) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        p.setActive(false);
        productRepository.save(p);
        auditLogService.log(actor, "DEACTIVATE_PRODUCT", "PRODUCT", p.getId().toString(), "Deactivated product: " + p.getName(), ip);
    }

    private void applyProductFields(Product p, ProductCategory category, ProductRequest req) {
        p.setCategory(category);
        p.setName(req.name().trim());
        p.setModelNumber(trimOrNull(req.modelNumber()));
        p.setSku(trimOrNull(req.sku()));
        p.setDescription(trimOrNull(req.description()));
        p.setItemType(req.itemType());
        p.setImageUrl(trimOrNull(req.imageUrl()));
        p.setDefaultWarrantyMonths(req.defaultWarrantyMonths());
        p.setRequiresSerialNumber(req.requiresSerialNumber());
        p.setActive(req.active());
    }

    private ProductCategoryDto toCategoryDto(ProductCategory c) {
        return new ProductCategoryDto(c.getId(), c.getName(), c.getSlug(), c.getDescription(), c.getDisplayOrder(), c.isActive());
    }

    public ProductDto toProductDto(Product p) {
        return new ProductDto(
                p.getId(),
                p.getCategory().getId(),
                p.getCategory().getName(),
                p.getName(),
                p.getModelNumber(),
                p.getSku(),
                p.getDescription(),
                p.getItemType(),
                p.getImageUrl(),
                p.getDefaultWarrantyMonths(),
                p.isRequiresSerialNumber(),
                p.isActive(),
                p.getCreatedAt(),
                p.getUpdatedAt()
        );
    }

    private String toSlug(String input) {
        return input.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
    }

    private String trimOrNull(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }
}
