package org.example.toancoffeeshop.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.dto.request.LoyaltyPointsConfigRequest;
import org.example.toancoffeeshop.dto.request.TierRequest;
import org.example.toancoffeeshop.dto.request.TierBenefitRequest;
import org.example.toancoffeeshop.dto.response.ApiResponse;
import org.example.toancoffeeshop.dto.response.LoyaltyConfigResponse;
import org.example.toancoffeeshop.dto.response.TierResponse;
import org.example.toancoffeeshop.dto.response.TierBenefitResponse;
import org.example.toancoffeeshop.service.LoyaltyConfigService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller for loyalty configuration management (Story 23 & 26)
 */
@RestController
@RequestMapping("/api/loyalty/config")
@RequiredArgsConstructor
public class LoyaltyConfigController {

    private final LoyaltyConfigService loyaltyConfigService;



    /**
     * AC 23.5: Get current loyalty configuration
     * GET /loyalty/config → 200 OK với current configuration
     * AC 23.6: Authorization - Chỉ user có permission LOYALTY:CONFIG
     */
    @GetMapping
    @PreAuthorize("hasAuthority('LOYALTY:CONFIG')")
    public ResponseEntity<ApiResponse<LoyaltyConfigResponse>> getConfig() {
        LoyaltyConfigResponse config = loyaltyConfigService.getConfig();
        return ResponseEntity.ok(
                ApiResponse.success("Cấu hình loyalty hiện tại", config)
        );
    }

    /**
     * AC 23.1 & 23.3: Configure points rules and expiration
     * PUT /loyalty/config/points → 200 OK
     * 
     * Accepts:
     * - points_per_currency (e.g., 1 point per 10,000 VND)
     * - min_order_amount
     * - excluded_categories
     * - expiration_months (default: 12)
     * - evaluation_period_months (default: 12)
     * 
     * AC 23.4 Validations:
     * - points_per_currency > 0 ✓
     * - expiration_months >= 1 ✓
     * - evaluation_period_months >= 1 ✓
     * 
     * AC 23.6: Authorization - Chỉ user có permission LOYALTY:CONFIG
     */
    @PutMapping("/points")
    @PreAuthorize("hasAuthority('LOYALTY:CONFIG')")
    public ResponseEntity<ApiResponse<LoyaltyConfigResponse>> updatePointsConfig(
            @Valid @RequestBody LoyaltyPointsConfigRequest request) {

        LoyaltyConfigResponse response = loyaltyConfigService.updatePointsConfig(request);
        return ResponseEntity.ok(
                ApiResponse.success("Cấu hình điểm được cập nhật thành công", response)
        );
    }

    // ════════════════════════════════════ Story 23 AC 23.2: Configure Tiers ════════════════════════════════════

    /**
     * Get all tiers
     * GET /loyalty/config/tiers → 200 OK
     */
    @GetMapping("/tiers")
    @PreAuthorize("hasAuthority('LOYALTY:CONFIG')")
    public ResponseEntity<ApiResponse<List<TierResponse>>> getAllTiers() {
        List<TierResponse> tiers = loyaltyConfigService.getAllTiers();
        return ResponseEntity.ok(
                ApiResponse.success("Danh sách tiers", tiers)
        );
    }

    /**
     * Get single tier by id
     */
    @GetMapping("/tiers/{tierId}")
    @PreAuthorize("hasAuthority('LOYALTY:CONFIG')")
    public ResponseEntity<ApiResponse<TierResponse>> getTierById(@PathVariable Long tierId) {
        TierResponse tier = loyaltyConfigService.getTierById(tierId);
        return ResponseEntity.ok(
                ApiResponse.success("Chi tiết tier", tier)
        );
    }

    /**
     * AC 23.2: Create a new loyalty tier
     * POST /loyalty/config/tiers → 200 OK
     * 
     * Tier structure: { name, min_points, max_points, benefits }
     * Default tiers: BRONZE (0-999), SILVER (1000-4999), GOLD (5000-9999), PLATINUM (10000+)
     * 
     * AC 23.4 Validation:
     * - Tier ranges phải liên tục, không overlap ✓
     * 
     * AC 23.6: Authorization - Chỉ user có permission LOYALTY:CONFIG
     */
    @PostMapping("/tiers")
    @PreAuthorize("hasAuthority('LOYALTY:CONFIG')")
    public ResponseEntity<ApiResponse<TierResponse>> createTier(
            @Valid @RequestBody TierRequest request) {

        TierResponse response = loyaltyConfigService.createTier(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tier được tạo thành công", response));
    }

    /**
     * Update an existing tier
     */
    @PutMapping("/tiers/{tierId}")
    @PreAuthorize("hasAuthority('LOYALTY:CONFIG')")
    public ResponseEntity<ApiResponse<TierResponse>> updateTier(
            @PathVariable Long tierId,
            @Valid @RequestBody TierRequest request) {

        TierResponse response = loyaltyConfigService.updateTier(tierId, request);
        return ResponseEntity.ok(
                ApiResponse.success("Tier được cập nhật thành công", response)
        );
    }

    /**
     * Delete a tier
     */
    @DeleteMapping("/tiers/{tierId}")
    @PreAuthorize("hasAuthority('LOYALTY:CONFIG')")
    public ResponseEntity<ApiResponse<Void>> deleteTier(@PathVariable Long tierId) {
        loyaltyConfigService.deleteTier(tierId);
        return ResponseEntity.noContent().build();
    }

    // ════════════════════════════════════ Story 26 AC 26.1-26.4: Manage Tier Benefits ════════════════════════════════════

    /**
     * AC 26.2: Get tier benefits
     * GET /loyalty/tiers/:tier_id/benefits → 200 OK với list benefits
     * AC 26.7: Authorization - Chỉ user có permission LOYALTY:MANAGE_BENEFITS
     */
    @GetMapping("/tiers/{tierId}/benefits")
    @PreAuthorize("hasAuthority('LOYALTY:MANAGE_BENEFITS')")
    public ResponseEntity<ApiResponse<List<TierBenefitResponse>>> getTierBenefits(
            @PathVariable Long tierId) {

        List<TierBenefitResponse> benefits = loyaltyConfigService.getTierBenefits(tierId);
        return ResponseEntity.ok(
                ApiResponse.success("Danh sách benefits của tier", benefits)
        );
    }

    /**
     * AC 26.1: Create benefit for a tier
     * POST /loyalty/tiers/:tier_id/benefits → 201 Created
     * 
     * Body: { "type": "DISCOUNT", "value": 10, "description": "10% off all orders" }
     * Benefit types: DISCOUNT, FREE_SHIPPING, EXCLUSIVE_ACCESS, BONUS_POINTS, GIFT
     * 
     * AC 26.6 Validation:
     * - Discount value: 0-100 (percentage) ✓
     * - Benefit type invalid → 400 Bad Request: "Invalid benefit type" ✓
     * 
     * AC 26.7: Authorization - Chỉ user có permission LOYALTY:MANAGE_BENEFITS
     */
    @PostMapping("/tiers/{tierId}/benefits")
    @PreAuthorize("hasAuthority('LOYALTY:MANAGE_BENEFITS')")
    public ResponseEntity<ApiResponse<TierBenefitResponse>> addBenefit(
            @PathVariable Long tierId,
            @Valid @RequestBody TierBenefitRequest request) {

        TierBenefitResponse response = loyaltyConfigService.addBenefit(tierId, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Benefit được thêm thành công", response));
    }

    /**
     * AC 26.3: Update benefit
     * PUT /loyalty/tiers/:tier_id/benefits/:benefit_id → 200 OK
     * AC 26.7: Authorization - Chỉ user có permission LOYALTY:MANAGE_BENEFITS
     */
    @PutMapping("/tiers/{tierId}/benefits/{benefitId}")
    @PreAuthorize("hasAuthority('LOYALTY:MANAGE_BENEFITS')")
    public ResponseEntity<ApiResponse<TierBenefitResponse>> updateBenefit(
            @PathVariable Long tierId,
            @PathVariable Long benefitId,
            @Valid @RequestBody TierBenefitRequest request) {

        TierBenefitResponse response = loyaltyConfigService.updateBenefit(tierId, benefitId, request);
        return ResponseEntity.ok(
                ApiResponse.success("Benefit được cập nhật thành công", response)
        );
    }

    /**
     * AC 26.4: Delete benefit
     * DELETE /loyalty/tiers/:tier_id/benefits/:benefit_id → 200 OK
     * AC 26.7: Authorization - Chỉ user có permission LOYALTY:MANAGE_BENEFITS
     */
    @DeleteMapping("/tiers/{tierId}/benefits/{benefitId}")
    @PreAuthorize("hasAuthority('LOYALTY:MANAGE_BENEFITS')")
    public ResponseEntity<ApiResponse<Void>> deleteBenefit(
            @PathVariable Long tierId,
            @PathVariable Long benefitId) {

        loyaltyConfigService.deleteBenefit(tierId, benefitId);
        return ResponseEntity.noContent().build();
    }
}
