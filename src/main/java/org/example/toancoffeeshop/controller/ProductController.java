package org.example.toancoffeeshop.controller;

import org.example.toancoffeeshop.dto.request.*;
import org.example.toancoffeeshop.dto.response.ApiResponse;
import org.example.toancoffeeshop.dto.response.ProductIngredientResponse;
import org.example.toancoffeeshop.dto.response.ProductResponse;
import org.example.toancoffeeshop.service.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {
    private final ProductService productService;

    /**
     * API tạo mới một sản phẩm.
     */
    @PostMapping
    public ResponseEntity<ApiResponse<ProductResponse>> createProduct(@RequestBody CreateProductRequest request) {
        ProductResponse response = productService.createProduct(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(true, "Tạo sản phẩm thành công", response));
    }

    /**
     * API lấy thông tin chi tiết của một sản phẩm dựa trên ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> getProductById(@PathVariable String id) {
        ProductResponse response = productService.getProductById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Lấy thông tin sản phẩm thành công", response));
    }

    /**
     * API lấy danh sách sản phẩm có hỗ trợ phân trang, tìm kiếm và lọc.
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<ProductResponse>>> listProducts(
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) Boolean isAvailable,
            @RequestParam(required = false) Double priceMin,
            @RequestParam(required = false) Double priceMax,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String order,
            Pageable pageable) {
        Page<ProductResponse> response = productService.listProducts(
                categoryId, isAvailable, priceMin, priceMax, search, sort, order, pageable);
        return ResponseEntity.ok(new ApiResponse<>(true, "Lấy danh sách sản phẩm thành công", response));
    }

    /**
     * API cập nhật thông tin của một sản phẩm hiện có.
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> updateProduct(
            @PathVariable String id,
            @RequestBody UpdateProductRequest request) {
        ProductResponse response = productService.updateProduct(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cập nhật sản phẩm thành công", response));
    }

    /**
     * API xóa mềm một sản phẩm.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteProduct(@PathVariable String id) {
        productService.deleteProduct(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Xóa sản phẩm thành công", null));
    }

    /**
     * API nhân bản (tạo bản sao) của một sản phẩm.
     */
    @PostMapping("/{id}/duplicate")
    public ResponseEntity<ApiResponse<ProductResponse>> duplicateProduct(@PathVariable String id) {
        ProductResponse response = productService.duplicateProduct(id);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(true, "Nhân bản sản phẩm thành công", response));
    }

    // ================== Ingredients endpoints (Quản lý nguyên liệu) ==================

    /**
     * API gán danh sách nguyên liệu (công thức) cho sản phẩm.
     */
    @PostMapping("/{id}/ingredients")
    @PreAuthorize("hasAuthority('PRODUCT:UPDATE')")
    public ResponseEntity<ApiResponse<Void>> assignIngredients(
            @PathVariable String id,
            @RequestBody AssignIngredientsRequest request) {
        productService.assignIngredients(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Gán nguyên liệu thành công", null));
    }

    /**
     * API cập nhật số lượng và đơn vị của một nguyên liệu cụ thể trong sản phẩm.
     */
    @PutMapping("/{id}/ingredients/{ingredientId}")
    @PreAuthorize("hasAuthority('PRODUCT:UPDATE')")
    public ResponseEntity<ApiResponse<Void>> updateIngredientQuantity(
            @PathVariable String id,
            @PathVariable String ingredientId,
            @RequestBody UpdateIngredientQuantityRequest request) {
        productService.updateIngredientQuantity(id, ingredientId, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cập nhật số lượng nguyên liệu thành công", null));
    }


    /**
     * API xóa một nguyên liệu khỏi công thức của sản phẩm.
     */
    @DeleteMapping("/{id}/ingredients/{ingredientId}")
    @PreAuthorize("hasAuthority('PRODUCT:UPDATE')")
    public ResponseEntity<ApiResponse<Void>> removeIngredient(
            @PathVariable String id,
            @PathVariable String ingredientId) {
        productService.removeIngredient(id, ingredientId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Xóa nguyên liệu thành công", null));
    }


    /**
     * API lấy danh sách chi tiết các nguyên liệu cấu thành sản phẩm.
     */
    @GetMapping("/{id}/ingredients")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getProductIngredients(
            @PathVariable String id) {
        Map<String, Object> response = productService.getProductIngredients(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Lấy danh sách nguyên liệu thành công", response));
    }

    // ================== Category & Tags endpoints (Quản lý danh mục và thẻ) ==================

    /**
     * API thay đổi danh mục chính của sản phẩm.
     */
    @PutMapping("/{id}/category")
    public ResponseEntity<ApiResponse<Void>> assignCategory(
            @PathVariable String id,
            @RequestBody AssignCategoryRequest request) {
        productService.assignCategory(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Gán danh mục thành công", null));
    }

    /**
     * API gán nhiều thẻ (tags) phân loại phụ cho sản phẩm.
     */
    @PostMapping("/{id}/tags")
    public ResponseEntity<ApiResponse<Void>> assignTags(
            @PathVariable String id,
            @RequestBody AssignTagsRequest request) {
        productService.assignTags(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Gán thẻ thành công", null));
    }

    /**
     * API cập nhật danh mục cho nhiều sản phẩm cùng lúc.
     */
    @PutMapping("/bulk/category")
    public ResponseEntity<ApiResponse<Void>> bulkCategorizeProducts(
            @RequestBody BulkCategorizeProductRequest request) {
        productService.bulkCategorizeProducts(request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Phân loại sản phẩm hàng loạt thành công", null));
    }
}