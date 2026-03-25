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
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {
    private final ProductService productService;

    @PostMapping
    public ResponseEntity<ApiResponse<ProductResponse>> createProduct(@RequestBody CreateProductRequest request) {
        ProductResponse response = productService.createProduct(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(true, "Product created successfully", response));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> getProductById(@PathVariable String id) {
        ProductResponse response = productService.getProductById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Product retrieved successfully", response));
    }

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
        return ResponseEntity.ok(new ApiResponse<>(true, "Products retrieved successfully", response));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> updateProduct(
            @PathVariable String id,
            @RequestBody UpdateProductRequest request) {
        ProductResponse response = productService.updateProduct(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Product updated successfully", response));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteProduct(@PathVariable String id) {
        productService.deleteProduct(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Product deleted successfully", null));
    }

    @PostMapping("/{id}/duplicate")
    public ResponseEntity<ApiResponse<ProductResponse>> duplicateProduct(@PathVariable String id) {
        ProductResponse response = productService.duplicateProduct(id);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(true, "Product duplicated successfully", response));
    }

    // Ingredients endpoints
    @PostMapping("/{id}/ingredients")
    public ResponseEntity<ApiResponse<Void>> assignIngredients(
            @PathVariable String id,
            @RequestBody AssignIngredientsRequest request) {
        productService.assignIngredients(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Ingredients assigned successfully", null));
    }

    @PutMapping("/{id}/ingredients/{ingredientId}")
    public ResponseEntity<ApiResponse<Void>> updateIngredientQuantity(
            @PathVariable String id,
            @PathVariable String ingredientId,
            @RequestBody UpdateIngredientQuantityRequest request) {
        productService.updateIngredientQuantity(id, ingredientId, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Ingredient quantity updated successfully", null));
    }

    @DeleteMapping("/{id}/ingredients/{ingredientId}")
    public ResponseEntity<ApiResponse<Void>> removeIngredient(
            @PathVariable String id,
            @PathVariable String ingredientId) {
        productService.removeIngredient(id, ingredientId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Ingredient removed successfully", null));
    }

    @GetMapping("/{id}/ingredients")
    public ResponseEntity<ApiResponse<List<ProductIngredientResponse>>> getProductIngredients(
            @PathVariable String id) {
        List<ProductIngredientResponse> response = productService.getProductIngredients(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Product ingredients retrieved successfully", response));
    }

    // Category endpoints
    @PutMapping("/{id}/category")
    public ResponseEntity<ApiResponse<Void>> assignCategory(
            @PathVariable String id,
            @RequestBody AssignCategoryRequest request) {
        productService.assignCategory(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Category assigned successfully", null));
    }

    @PostMapping("/{id}/tags")
    public ResponseEntity<ApiResponse<Void>> assignTags(
            @PathVariable String id,
            @RequestBody AssignTagsRequest request) {
        productService.assignTags(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Tags assigned successfully", null));
    }

    @PutMapping("/bulk/category")
    public ResponseEntity<ApiResponse<Void>> bulkCategorizeProducts(
            @RequestBody BulkCategorizeProductRequest request) {
        productService.bulkCategorizeProducts(request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Products categorized successfully", null));
    }
}
