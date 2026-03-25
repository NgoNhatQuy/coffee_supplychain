package org.example.toancoffeeshop.controller;

import org.example.toancoffeeshop.dto.request.CreateCategoryRequest;
import org.example.toancoffeeshop.dto.request.ReorderCategoryRequest;
import org.example.toancoffeeshop.dto.request.UpdateCategoryRequest;
import org.example.toancoffeeshop.dto.response.ApiResponse;
import org.example.toancoffeeshop.dto.response.CategoryResponse;
import org.example.toancoffeeshop.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
public class CategoryController {
    private final CategoryService categoryService;

    @PostMapping
    public ResponseEntity<ApiResponse<CategoryResponse>> createCategory(@RequestBody CreateCategoryRequest request) {
        CategoryResponse response = categoryService.createCategory(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(true, "Category created successfully", response));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CategoryResponse>> getCategoryById(@PathVariable String id) {
        CategoryResponse response = categoryService.getCategoryById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Category retrieved successfully", response));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> listCategories(
            @RequestParam(required = false) String parentId,
            @RequestParam(required = false) Boolean isActive) {
        List<CategoryResponse> response = categoryService.listCategories(parentId, isActive);
        return ResponseEntity.ok(new ApiResponse<>(true, "Categories retrieved successfully", response));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CategoryResponse>> updateCategory(
            @PathVariable String id,
            @RequestBody UpdateCategoryRequest request) {
        CategoryResponse response = categoryService.updateCategory(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Category updated successfully", response));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteCategory(@PathVariable String id) {
        categoryService.deleteCategory(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Category deleted successfully", null));
    }

    @PutMapping("/reorder")
    public ResponseEntity<ApiResponse<Void>> reorderCategories(@RequestBody ReorderCategoryRequest request) {
        categoryService.reorderCategories(request.getItems());
        return ResponseEntity.ok(new ApiResponse<>(true, "Categories reordered successfully", null));
    }
}
