package org.example.toancoffeeshop.controller;

import org.example.toancoffeeshop.dto.request.ReorderProductImagesRequest;
import org.example.toancoffeeshop.dto.response.ApiResponse;
import org.example.toancoffeeshop.dto.response.ProductImageResponse;
import org.example.toancoffeeshop.service.ProductImageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/products/{productId}/images")
@RequiredArgsConstructor
public class ProductImageController {
    private final ProductImageService productImageService;

    @PostMapping
    public ResponseEntity<ApiResponse<ProductImageResponse>> uploadImage(
            @PathVariable String productId,
            @RequestParam("file") MultipartFile file) {
        ProductImageResponse response = productImageService.uploadImage(productId, file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(true, "Image uploaded successfully", response));
    }

    @PostMapping("/bulk")
    public ResponseEntity<ApiResponse<List<ProductImageResponse>>> uploadImages(
            @PathVariable String productId,
            @RequestParam("files") List<MultipartFile> files) {
        List<ProductImageResponse> response = productImageService.uploadImages(productId, files);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(true, "Images uploaded successfully", response));
    }

    @PutMapping("/{imageId}/primary")
    public ResponseEntity<ApiResponse<Void>> setPrimaryImage(
            @PathVariable String productId,
            @PathVariable String imageId) {
        productImageService.setPrimaryImage(productId, imageId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Primary image set successfully", null));
    }

    @DeleteMapping("/{imageId}")
    public ResponseEntity<ApiResponse<Void>> deleteImage(
            @PathVariable String productId,
            @PathVariable String imageId) {
        productImageService.deleteImage(productId, imageId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Image deleted successfully", null));
    }

    @PutMapping("/reorder")
    public ResponseEntity<ApiResponse<Void>> reorderImages(
            @PathVariable String productId,
            @RequestBody ReorderProductImagesRequest request) {
        productImageService.reorderImages(productId, request.getItems());
        return ResponseEntity.ok(new ApiResponse<>(true, "Images reordered successfully", null));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ProductImageResponse>>> getProductImages(
            @PathVariable String productId) {
        List<ProductImageResponse> response = productImageService.getProductImages(productId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Product images retrieved successfully", response));
    }
}
