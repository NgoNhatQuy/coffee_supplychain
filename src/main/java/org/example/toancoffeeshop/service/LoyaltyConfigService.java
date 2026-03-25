package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.request.LoyaltyPointsConfigRequest;
import org.example.toancoffeeshop.dto.request.TierRequest;
import org.example.toancoffeeshop.dto.request.TierBenefitRequest;
import org.example.toancoffeeshop.dto.response.LoyaltyConfigResponse;
import org.example.toancoffeeshop.dto.response.TierResponse;
import org.example.toancoffeeshop.dto.response.TierBenefitResponse;

import java.util.List;

/**
 * Service for managing loyalty configuration (Story 23 & 26)
 */
public interface LoyaltyConfigService {

    // ── Points Configuration (Story 23) ──
    LoyaltyConfigResponse getConfig();
    LoyaltyConfigResponse updatePointsConfig(LoyaltyPointsConfigRequest request);

    // ── Tier Management (Story 23) ──
    List<TierResponse> getAllTiers();
    TierResponse getTierById(Long tierId);
    TierResponse createTier(TierRequest request);
    TierResponse updateTier(Long tierId, TierRequest request);
    void deleteTier(Long tierId);

    // ── Tier Benefit Management (Story 26) ──
    List<TierBenefitResponse> getTierBenefits(Long tierId);
    TierBenefitResponse addBenefit(Long tierId, TierBenefitRequest request);
    TierBenefitResponse updateBenefit(Long tierId, Long benefitId, TierBenefitRequest request);
    void deleteBenefit(Long tierId, Long benefitId);
}
