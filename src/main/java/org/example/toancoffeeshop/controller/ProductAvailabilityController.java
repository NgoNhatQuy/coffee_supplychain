package org.example.toancoffeeshop.controller;

import org.example.toancoffeeshop.dto.request.BulkUpdateAvailabilityRequest;
import org.example.toancoffeeshop.dto.request.SetFranchiseAvailabilityRequest;
import org.example.toancoffeeshop.dto.request.SetProductAvailabilityRequest;
import org.example.toancoffeeshop.dto.response.ApiResponse;
import org.example.toancoffeeshop.dto.response.ProductAvailabilityDetailsResponse;
import org.example.toancoffeeshop.dto.response.ProductAvailabilityResponse;
import org.example.toancoffeeshop.service.ProductAvailabilityService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductAvailabilityController {
    private final ProductAvailabilityService productAvailabilityService;

    @PutMapping("/{id}/availability")
    public ResponseEntity<ApiResponse<Void>> setGlobalAvailability(
            @PathVariable String id,
            @RequestBody SetProductAvailabilityRequest request) {
        productAvailabilityService.setGlobalAvailability(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Global availability set successfully", null));
    }

    @PutMapping("/{id}/availability/franchise/{franchiseId}")
    public ResponseEntity<ApiResponse<Void>> setFranchiseAvailability(
            @PathVariable String id,
            @PathVariable String franchiseId,
            @RequestBody SetFranchiseAvailabilityRequest request) {
        productAvailabilityService.setFranchiseAvailability(id, franchiseId, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Franchise availability set successfully", null));
    }

    @GetMapping("/{id}/availability")
    public ResponseEntity<ApiResponse<ProductAvailabilityDetailsResponse>> getAvailability(
            @PathVariable String id) {
        ProductAvailabilityDetailsResponse response = productAvailabilityService.getAvailability(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Availability retrieved successfully", response));
    }

    @PutMapping("/bulk/availability")
    public ResponseEntity<ApiResponse<Void>> bulkUpdateAvailability(
            @RequestBody BulkUpdateAvailabilityRequest request) {
        productAvailabilityService.bulkUpdateAvailability(request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bulk availability updated successfully", null));
    }

    @GetMapping("/{id}/availabilities")
    public ResponseEntity<ApiResponse<List<ProductAvailabilityResponse>>> getProductAvailabilities(
            @PathVariable String id) {
        List<ProductAvailabilityResponse> response = productAvailabilityService.getProductAvailabilities(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Product availabilities retrieved successfully", response));
    }
}
