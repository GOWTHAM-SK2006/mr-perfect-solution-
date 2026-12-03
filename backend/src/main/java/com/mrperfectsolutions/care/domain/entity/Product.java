package com.mrperfectsolutions.care.domain.entity;

import com.mrperfectsolutions.care.domain.enums.ProductItemType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "products")
public class Product extends BaseAuditEntity {

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private ProductCategory category;

    @Column(name = "name", nullable = false, length = 200)
    private String name;

    @Column(name = "model_number", length = 120)
    private String modelNumber;

    @Column(name = "sku", length = 100)
    private String sku;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_type", nullable = false, length = 30)
    private ProductItemType itemType = ProductItemType.PRODUCT;

    @Column(name = "image_url", length = 1000)
    private String imageUrl;

    @Column(name = "default_warranty_months")
    private Integer defaultWarrantyMonths;

    @Column(name = "requires_serial_number", nullable = false)
    private boolean requiresSerialNumber = false;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    public ProductCategory getCategory() { return category; }
    public void setCategory(ProductCategory category) { this.category = category; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getModelNumber() { return modelNumber; }
    public void setModelNumber(String modelNumber) { this.modelNumber = modelNumber; }
    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public ProductItemType getItemType() { return itemType; }
    public void setItemType(ProductItemType itemType) { this.itemType = itemType; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public Integer getDefaultWarrantyMonths() { return defaultWarrantyMonths; }
    public void setDefaultWarrantyMonths(Integer defaultWarrantyMonths) { this.defaultWarrantyMonths = defaultWarrantyMonths; }
    public boolean isRequiresSerialNumber() { return requiresSerialNumber; }
    public void setRequiresSerialNumber(boolean requiresSerialNumber) { this.requiresSerialNumber = requiresSerialNumber; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}

