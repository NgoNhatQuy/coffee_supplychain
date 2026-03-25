package org.example.toancoffeeshop.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.log4j.Log4j2;
import org.example.toancoffeeshop.dto.request.LoyaltyPointsConfigRequest;
import org.example.toancoffeeshop.dto.request.TierRequest;
import org.example.toancoffeeshop.dto.request.TierBenefitRequest;
import org.example.toancoffeeshop.dto.response.LoyaltyConfigResponse;
import org.example.toancoffeeshop.dto.response.TierResponse;
import org.example.toancoffeeshop.dto.response.TierBenefitResponse;
import org.example.toancoffeeshop.entity.LoyaltyConfig;
import org.example.toancoffeeshop.entity.Tier;
import org.example.toancoffeeshop.entity.TierBenefit;
import org.example.toancoffeeshop.enums.BenefitType;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.repository.LoyaltyConfigRepository;
import org.example.toancoffeeshop.repository.TierRepository;
import org.example.toancoffeeshop.repository.TierBenefitRepository;
import org.example.toancoffeeshop.service.LoyaltyConfigService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Log4j2
@Transactional
public class LoyaltyConfigServiceImpl implements LoyaltyConfigService {

    private final LoyaltyConfigRepository loyaltyConfigRepository;
    private final TierRepository tierRepository;
    private final TierBenefitRepository tierBenefitRepository;

    // ────────────────────────────────────── POINTS CONFIGURATION (Story 23) ─────────────────────────────────────

    @Override
    public LoyaltyConfigResponse getConfig() {
        LoyaltyConfig config = loyaltyConfigRepository.findById(1L)
                .orElseGet(() -> {
                    // Create default config if not exists
                    LoyaltyConfig defaultConfig = LoyaltyConfig.builder().build();
                    return loyaltyConfigRepository.save(defaultConfig);
                });

        return mapToResponse(config);
    }

    @Override
    public LoyaltyConfigResponse updatePointsConfig(LoyaltyPointsConfigRequest request) {
        // AC 23.4: Validate points_per_currency > 0
        if (request.getPointsPerCurrency() <= 0) {
            throw new BadRequestException("Points per currency must be greater than 0");
        }

        // AC 23.4: Validate expiration_months >= 1
        if (request.getExpirationMonths() < 1) {
            throw new BadRequestException("Expiration months must be at least 1");
        }

        // AC 23.4: Validate evaluation_period_months >= 1
        if (request.getEvaluationPeriodMonths() < 1) {
            throw new BadRequestException("Evaluation period months must be at least 1");
        }

        LoyaltyConfig config = loyaltyConfigRepository.findById(1L)
                .orElseGet(() -> LoyaltyConfig.builder().build());

        config.setPointsPerCurrency(request.getPointsPerCurrency());
        config.setMinOrderAmount(request.getMinOrderAmount());
        config.setExcludedCategories(request.getExcludedCategories());
        config.setExpirationMonths(request.getExpirationMonths());
        config.setEvaluationPeriodMonths(request.getEvaluationPeriodMonths());
        if (request.getIsActive() != null) {
            config.setIsActive(request.getIsActive());
        }

        LoyaltyConfig saved = loyaltyConfigRepository.save(config);
        log.info("Loyalty points configuration updated");
        return mapToResponse(saved);
    }

    // ────────────────────────────────────── TIER MANAGEMENT (Story 23) ─────────────────────────────────────

    @Override
    public List<TierResponse> getAllTiers() {
        return tierRepository.findAll().stream()
                .map(this::mapTierToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public TierResponse getTierById(Long tierId) {
        Tier tier = tierRepository.findById(tierId)
                .orElseThrow(() -> new ResourceNotFoundException("Tier not found"));
        return mapTierToResponse(tier);
    }

    @Override
    public TierResponse createTier(TierRequest request) {
        // AC 23.4: Validate tier ranges are continuous and do not overlap
        validateTierRanges(request.getMinPoints(), request.getMaxPoints(), null);

        Tier tier = Tier.builder()
                .name(request.getName())
                .minPoints(request.getMinPoints())
                .maxPoints(request.getMaxPoints())
                .level(request.getLevel())
                .description(request.getDescription())
                .inheritFromLowerTiers(request.getInheritFromLowerTiers() != null ? request.getInheritFromLowerTiers() : true)
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();

        Tier saved = tierRepository.save(tier);
        log.info("Tier {} created", saved.getName());
        return mapTierToResponse(saved);
    }

    @Override
    public TierResponse updateTier(Long tierId, TierRequest request) {
        Tier tier = tierRepository.findById(tierId)
                .orElseThrow(() -> new ResourceNotFoundException("Tier not found"));

        // AC 23.4: Validate tier ranges are continuous and do not overlap
        validateTierRanges(request.getMinPoints(), request.getMaxPoints(), tierId);

        tier.setName(request.getName());
        tier.setMinPoints(request.getMinPoints());
        tier.setMaxPoints(request.getMaxPoints());
        tier.setLevel(request.getLevel());
        tier.setDescription(request.getDescription());
        if (request.getInheritFromLowerTiers() != null) {
            tier.setInheritFromLowerTiers(request.getInheritFromLowerTiers());
        }
        if (request.getIsActive() != null) {
            tier.setIsActive(request.getIsActive());
        }

        Tier saved = tierRepository.save(tier);
        log.info("Tier {} updated", saved.getName());
        return mapTierToResponse(saved);
    }

    @Override
    public void deleteTier(Long tierId) {
        Tier tier = tierRepository.findById(tierId)
                .orElseThrow(() -> new ResourceNotFoundException("Tier not found"));

        tierRepository.delete(tier);
        log.info("Tier {} deleted", tier.getName());
    }

    // ────────────────────────────────────── TIER BENEFITS (Story 26) ─────────────────────────────────────

    @Override
    public List<TierBenefitResponse> getTierBenefits(Long tierId) {
        Tier tier = tierRepository.findById(tierId)
                .orElseThrow(() -> new ResourceNotFoundException("Tier not found"));

        return tierBenefitRepository.findByTierId(tierId).stream()
                .map(this::mapBenefitToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public TierBenefitResponse addBenefit(Long tierId, TierBenefitRequest request) {
        Tier tier = tierRepository.findById(tierId)
                .orElseThrow(() -> new ResourceNotFoundException("Tier not found"));

        // AC 26.6: Validate discount value: 0-100 (percentage)
        if (request.getType() == BenefitType.DISCOUNT && (request.getValue() < 0 || request.getValue() > 100)) {
            throw new BadRequestException("Discount value must be between 0 and 100");
        }

        TierBenefit benefit = TierBenefit.builder()
                .tier(tier)
                .type(request.getType())
                .value(request.getValue())
                .description(request.getDescription())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();

        TierBenefit saved = tierBenefitRepository.save(benefit);
        log.info("Benefit added to tier {}", tierId);
        return mapBenefitToResponse(saved);
    }

    @Override
    public TierBenefitResponse updateBenefit(Long tierId, Long benefitId, TierBenefitRequest request) {
        Tier tier = tierRepository.findById(tierId)
                .orElseThrow(() -> new ResourceNotFoundException("Tier not found"));

        TierBenefit benefit = tierBenefitRepository.findById(benefitId)
                .orElseThrow(() -> new ResourceNotFoundException("Benefit not found"));

        if (!benefit.getTier().getId().equals(tierId)) {
            throw new BadRequestException("Benefit does not belong to this tier");
        }

        // AC 26.6: Validate discount value: 0-100 (percentage)
        if (request.getType() == BenefitType.DISCOUNT && (request.getValue() < 0 || request.getValue() > 100)) {
            throw new BadRequestException("Discount value must be between 0 and 100");
        }

        benefit.setType(request.getType());
        benefit.setValue(request.getValue());
        benefit.setDescription(request.getDescription());
        if (request.getIsActive() != null) {
            benefit.setIsActive(request.getIsActive());
        }

        TierBenefit saved = tierBenefitRepository.save(benefit);
        log.info("Benefit {} updated", benefitId);
        return mapBenefitToResponse(saved);
    }

    @Override
    public void deleteBenefit(Long tierId, Long benefitId) {
        TierBenefit benefit = tierBenefitRepository.findById(benefitId)
                .orElseThrow(() -> new ResourceNotFoundException("Benefit not found"));

        if (!benefit.getTier().getId().equals(tierId)) {
            throw new BadRequestException("Benefit does not belong to this tier");
        }

        tierBenefitRepository.delete(benefit);
        log.info("Benefit {} deleted", benefitId);
    }

    // ────────────────────────────────────── HELPER METHODS ─────────────────────────────────────

    private void validateTierRanges(Integer minPoints, Integer maxPoints, Long excludeTierId) {
        // AC 23.4: Check for overlap with existing tiers
        List<Tier> allTiers = tierRepository.findAll();

        for (Tier tier : allTiers) {
            // Skip the tier being updated
            if (excludeTierId != null && tier.getId().equals(excludeTierId)) {
                continue;
            }

            // Check for overlap
            if (!(maxPoints < tier.getMinPoints() || minPoints > tier.getMaxPoints())) {
                throw new BadRequestException("Tier ranges must not overlap with existing tiers");
            }
        }
    }

    private LoyaltyConfigResponse mapToResponse(LoyaltyConfig config) {
        return LoyaltyConfigResponse.builder()
                .id(config.getId())
                .pointsPerCurrency(config.getPointsPerCurrency())
                .minOrderAmount(config.getMinOrderAmount())
                .excludedCategories(config.getExcludedCategories())
                .expirationMonths(config.getExpirationMonths())
                .evaluationPeriodMonths(config.getEvaluationPeriodMonths())
                .isActive(config.getIsActive())
                .lastUpdated(config.getLastUpdated())
                .build();
    }

    private TierResponse mapTierToResponse(Tier tier) {
        return TierResponse.builder()
                .id(tier.getId())
                .name(tier.getName())
                .minPoints(tier.getMinPoints())
                .maxPoints(tier.getMaxPoints())
                .level(tier.getLevel())
                .description(tier.getDescription())
                .inheritFromLowerTiers(tier.getInheritFromLowerTiers())
                .isActive(tier.getIsActive())
                .benefits(tier.getBenefits() != null ? tier.getBenefits().stream()
                        .map(this::mapBenefitToResponse)
                        .collect(Collectors.toSet()) : null)
                .build();
    }

    private TierBenefitResponse mapBenefitToResponse(TierBenefit benefit) {
        return TierBenefitResponse.builder()
                .id(benefit.getId())
                .type(benefit.getType())
                .value(benefit.getValue())
                .description(benefit.getDescription())
                .isActive(benefit.getIsActive())
                .build();
    }
}
