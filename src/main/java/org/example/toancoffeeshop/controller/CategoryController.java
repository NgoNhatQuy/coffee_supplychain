package org.example.toancoffeeshop.controller;

import org.example.toancoffeeshop.dto.response.ApiResponse;
import org.example.toancoffeeshop.dto.response.CategoryResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private static final List<CategoryResponse> DEFAULT_CATEGORIES = List.of(
            new CategoryResponse(1L, "General"),
            new CategoryResponse(2L, "Coffee"),
            new CategoryResponse(3L, "Food"),
            new CategoryResponse(4L, "Accessories")
    );

    @GetMapping
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> getCategories() {
        return ResponseEntity.ok(ApiResponse.success("Danh sách danh mục", DEFAULT_CATEGORIES));
    }

    @GetMapping("/active")
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> getActiveCategories() {
        return ResponseEntity.ok(ApiResponse.success("Danh sách danh mục đang hoạt động", DEFAULT_CATEGORIES));
    }
}
