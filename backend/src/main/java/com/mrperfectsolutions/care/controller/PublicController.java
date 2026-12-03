package com.mrperfectsolutions.care.controller;

import com.mrperfectsolutions.care.dto.ApiResponse;
import com.mrperfectsolutions.care.dto.product.ProductDtos.ProductCategoryDto;
import com.mrperfectsolutions.care.dto.product.ProductDtos.ProductDto;
import com.mrperfectsolutions.care.service.ProductService;
import com.mrperfectsolutions.care.service.SettingsService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
@Tag(name = "Public Catalogue & Company Info")
public class PublicController {

    private final ProductService productService;
    private final SettingsService settingsService;

    public PublicController(ProductService productService, SettingsService settingsService) {
        this.productService = productService;
        this.settingsService = settingsService;
    }

    @GetMapping("/public/settings")
    public ApiResponse<Map<String, String>> getPublicSettings() {
        return ApiResponse.ok(settingsService.getPublicSettings());
    }

    @GetMapping("/products")
    public ApiResponse<List<ProductDto>> listActiveProducts(@RequestParam(required = false) UUID categoryId) {
        return ApiResponse.ok(productService.listActiveProducts(categoryId));
    }

    @GetMapping("/product-categories")
    public ApiResponse<List<ProductCategoryDto>> listActiveCategories() {
        return ApiResponse.ok(productService.listActiveCategories());
    }
}
