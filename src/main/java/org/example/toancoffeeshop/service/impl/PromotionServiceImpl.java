package org.example.toancoffeeshop.service.impl;

import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.dto.request.PromotionRequest;
import org.example.toancoffeeshop.entity.Promotion;
import org.example.toancoffeeshop.enums.DiscountType;
import org.example.toancoffeeshop.enums.PromotionStatus;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.repository.CouponRepository;
import org.example.toancoffeeshop.repository.PromotionRepository;
import org.example.toancoffeeshop.service.PromotionService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PromotionServiceImpl implements PromotionService {

    private final CouponRepository couponRepository;
    private final PromotionRepository promotionRepository;
    private final org.example.toancoffeeshop.repository.SegmentRepository segmentRepository;
    private final org.example.toancoffeeshop.repository.CustomerRepository customerRepository;

    @Override
    public Promotion createPromotion(Promotion promotion) {
        if (promotion.getName() == null || promotion.getName().isBlank()
                || promotion.getDiscountType() == null
                || promotion.getDiscountValue() == 0
                || promotion.getStartDate() == null
                || promotion.getEndDate() == null) {
            throw new BadRequestException("name, type, value, start_date, end_date are required");
        }
        promotion.setCurrentQuantity(0);
        promotion.setCreatedAt(LocalDateTime.now());
        if (promotion.getStatus() == null) {
            promotion.setStatus(PromotionStatus.DRAFT);
        }
        validatePromotion(promotion);
        return promotionRepository.save(promotion);
    }

    // Helper method to auto-calculate status based on dates
    private PromotionStatus calculatePromotionStatus(Promotion promotion) {
        if (promotion.getStatus() == PromotionStatus.DELETED || promotion.getStatus() == PromotionStatus.INACTIVE) {
            return promotion.getStatus();
        }
        
        LocalDateTime now = LocalDateTime.now();
        if (promotion.getStartDate() != null && now.isBefore(promotion.getStartDate())) {
            return PromotionStatus.SCHEDULED;
        }
        if (promotion.getEndDate() != null && now.isAfter(promotion.getEndDate())) {
            return PromotionStatus.EXPIRED;
        }
        if (promotion.getStatus() == PromotionStatus.ACTIVE) {
            return PromotionStatus.ACTIVE;
        }
        return PromotionStatus.DRAFT;
    }

    private void validatePromotion(Promotion promotion) {
        if (promotion.getEndDate() != null && promotion.getStartDate() != null && promotion.getEndDate().isBefore(promotion.getStartDate())) {
            throw new BadRequestException("End date must be after start date");
        }
        if (promotion.getDiscountType() == DiscountType.PERCENTAGE_DISCOUNT && promotion.getDiscountValue() > 100) {
            throw new BadRequestException("Invalid discount percentage");
        }
    }

    @Override
    public Page<Promotion> getAllPromotions(String status, String type, Pageable pageable) {
        DiscountType discountType = null;
        if (type != null && !type.isEmpty()) {
            try {
                discountType = DiscountType.valueOf(type);
            } catch (IllegalArgumentException e) {
                // Ignore invalid type
            }
        }
        
        PromotionStatus promotionStatus = null;
        if (status != null && !status.isEmpty()) {
            try {
                promotionStatus = PromotionStatus.valueOf(status);
            } catch (IllegalArgumentException e) {
                // Ignore invalid status
            }
        }
        
        return promotionRepository.findAllByStatusAndType(promotionStatus, discountType, pageable);
    }

    @Override
    public Promotion getPromotionById(Long id) {
        return promotionRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Promotion not found"));
    }

    @Override
    public Promotion updatePromotion(Long id, PromotionRequest request) {
        Promotion promotion = getPromotionById(id);
        PromotionStatus previousStatus = promotion.getStatus();

        if (PromotionStatus.ACTIVE.equals(promotion.getStatus())) {
            if (request.getEndDate() != null) {
                if (request.getEndDate().isBefore(promotion.getEndDate())) {
                     throw new BadRequestException("Cannot shorten end date of active promotion");
                }
                promotion.setEndDate(request.getEndDate());
                return promotionRepository.save(promotion);
            }
            throw new BadRequestException("Cannot update ACTIVE promotion except end_date extension");
        }
        if (request.getName() != null) promotion.setName(request.getName());
        if (request.getDiscountType() != null) promotion.setDiscountType(request.getDiscountType());
        if (request.getDiscountValue() != null) promotion.setDiscountValue(request.getDiscountValue());
        if (request.getMaxQuantity() != null) promotion.setMaxQuantity(request.getMaxQuantity());
        if (request.getStartDate() != null) promotion.setStartDate(request.getStartDate());
        if (request.getEndDate() != null) promotion.setEndDate(request.getEndDate());
        if (request.getMinOrderAmount() != null) promotion.setMinOrderAmount(request.getMinOrderAmount());
        if (request.getMinQuantity() != null) promotion.setMinQuantity(request.getMinQuantity());
        if (request.getApplicableProductIds() != null) promotion.setApplicableProductIds(request.getApplicableProductIds());
        if (request.getApplicableCategoryIds() != null) promotion.setApplicableCategoryIds(request.getApplicableCategoryIds());
        if (request.getMaxUsesPerCustomer() != null) promotion.setMaxUsesPerCustomer(request.getMaxUsesPerCustomer());
        if (request.getMaxDiscountAmount() != null) promotion.setMaxDiscountAmount(request.getMaxDiscountAmount());
        if (request.getStatus() != null) promotion.setStatus(request.getStatus());

        // If status is moved to ACTIVE via update, make it effective immediately.
        if (previousStatus != PromotionStatus.ACTIVE && PromotionStatus.ACTIVE.equals(promotion.getStatus())) {
            LocalDateTime now = LocalDateTime.now();
            if (promotion.getEndDate() != null && now.isAfter(promotion.getEndDate())) {
                throw new BadRequestException("Cannot activate promotion that already ended");
            }
            if (promotion.getStartDate() == null || now.isBefore(promotion.getStartDate())) {
                promotion.setStartDate(now);
            }
        }

        validatePromotion(promotion);
        return promotionRepository.save(promotion);
    }

    @Override
    public void deletePromotion(Long id) {
        Promotion promotion = getPromotionById(id);
        if (PromotionStatus.ACTIVE.equals(promotion.getStatus())) {
            throw new BadRequestException("Cannot delete active promotion");
        }
        promotion.setStatus(PromotionStatus.DELETED);
        promotionRepository.save(promotion);
    }

    @Override
    public void activatePromotion(Long id) {
        Promotion promotion = getPromotionById(id);
        LocalDateTime now = LocalDateTime.now();

        if (promotion.getEndDate() != null && now.isAfter(promotion.getEndDate())) {
            throw new BadRequestException("Cannot activate promotion that already ended");
        }

        // Activation should take effect immediately, even if the original start time is in the future.
        if (promotion.getStartDate() == null || now.isBefore(promotion.getStartDate())) {
            promotion.setStartDate(now);
        }

        promotion.setStatus(PromotionStatus.ACTIVE);
        promotionRepository.save(promotion);
    }

    @Override
    public void deactivatePromotion(Long id) {
        Promotion promotion = getPromotionById(id);
        promotion.setStatus(PromotionStatus.INACTIVE);
        promotionRepository.save(promotion);
    }

    @Override
    public org.example.toancoffeeshop.dto.response.PromotionStatsResponse getPromotionStats(Long id) {
        Promotion promotion = getPromotionById(id);

        java.util.List<org.example.toancoffeeshop.entity.Coupon> coupons = couponRepository.findByPromotionId(id);

        long redemptions = 0L;
        for (org.example.toancoffeeshop.entity.Coupon c : coupons) {
            if (c.getTimesUsed() != null) redemptions += c.getTimesUsed();
        }

        org.example.toancoffeeshop.dto.response.PromotionStatsResponse stats =
                new org.example.toancoffeeshop.dto.response.PromotionStatsResponse();
        stats.setSent(0);
        stats.setClicks(0);
        stats.setRedemptions(redemptions);
        stats.setRevenue(0.0);

        return stats;
    }

    @Override
    public java.util.Set<org.example.toancoffeeshop.dto.response.SegmentResponse> getTargetSegments(Long promotionId) {
        Promotion promotion = getPromotionById(promotionId);
        java.util.Set<org.example.toancoffeeshop.dto.response.SegmentResponse> resp = new java.util.HashSet<>();
        for (org.example.toancoffeeshop.entity.Segment s : promotion.getTargetSegments()) {
            resp.add(toSegmentResponse(s));
        }
        return resp;
    }

    @Override
    public void assignTargetSegments(Long promotionId, org.example.toancoffeeshop.dto.request.PromotionTargetRequest request) {
        Promotion promotion = getPromotionById(promotionId);
        java.util.Set<org.example.toancoffeeshop.entity.Segment> targets = new java.util.HashSet<>();
        if (request.getSegmentIds() != null) {
            for (Long sid : request.getSegmentIds()) {
                org.example.toancoffeeshop.entity.Segment s = segmentRepository.findById(sid)
                        .orElseThrow(() -> new org.example.toancoffeeshop.exception.BadRequestException("Segment not found"));
                targets.add(s);
            }
        }
        promotion.setTargetSegments(targets);
        promotion.setTargetingMode(request.getMode());
        promotionRepository.save(promotion);
    }

    @Override
    public void removeTargetSegment(Long promotionId, Long segmentId) {
        Promotion promotion = getPromotionById(promotionId);
        promotion.getTargetSegments().removeIf(s -> s.getId().equals(segmentId));
        promotionRepository.save(promotion);
    }

    @Override
    public org.example.toancoffeeshop.dto.response.PreviewReachResponse previewReach(Long promotionId) {
        Promotion promotion = getPromotionById(promotionId);
        org.example.toancoffeeshop.dto.response.PreviewReachResponse resp = new org.example.toancoffeeshop.dto.response.PreviewReachResponse();
        java.util.List<org.example.toancoffeeshop.dto.response.SegmentResponse> segs = new java.util.ArrayList<>();
        long total = 0L;
        for (org.example.toancoffeeshop.entity.Segment s : promotion.getTargetSegments()) {
            long count = 0L;
            if (s.getType() == org.example.toancoffeeshop.enums.SegmentType.AUTO && s.getLoyaltyTier() != null) {
                count = customerRepository.countByTier(s.getLoyaltyTier());
            } else {
                org.springframework.data.domain.Page<org.example.toancoffeeshop.entity.Customer> page =
                        segmentRepository.findCustomersBySegmentId(s.getId(), org.springframework.data.domain.PageRequest.of(0, 1));
                count = page.getTotalElements();
            }
            total += count;
            segs.add(toSegmentResponse(s));
        }
        resp.setTotalCustomers(total);
        resp.setSegments(segs);
        return resp;
    }

    private org.example.toancoffeeshop.dto.response.SegmentResponse toSegmentResponse(org.example.toancoffeeshop.entity.Segment s) {
        org.example.toancoffeeshop.dto.response.SegmentResponse r = new org.example.toancoffeeshop.dto.response.SegmentResponse();
        r.setId(s.getId());
        r.setName(s.getName());
        r.setDescription(s.getDescription());
        r.setType(s.getType());
        r.setLoyaltyTier(s.getLoyaltyTier());
        r.setCreatedAt(s.getCreatedAt());
        long cnt = 0L;
        if (s.getType() == org.example.toancoffeeshop.enums.SegmentType.AUTO && s.getLoyaltyTier() != null) {
            cnt = customerRepository.countByTier(s.getLoyaltyTier());
        } else {
            cnt = segmentRepository.findCustomersBySegmentId(s.getId(), org.springframework.data.domain.PageRequest.of(0,1)).getTotalElements();
        }
        r.setCustomerCount(cnt);
        return r;
    }

    @Override
    @Transactional
    public void issueCouponsToSegment(Long promotionId, Long segmentId) {
        Promotion promotion = getPromotionById(promotionId);
        org.example.toancoffeeshop.entity.Segment segment = segmentRepository.findById(segmentId)
                .orElseThrow(() -> new org.example.toancoffeeshop.exception.BadRequestException("Segment not found"));

        // Keep explicit mapping so UI can show which segments were targeted.
        promotion.getTargetSegments().add(segment);
        promotionRepository.save(promotion);

        int page = 0;
        int size = 100;
        int created = 0;
        java.util.Set<Long> existingUserIds = couponRepository.findByPromotionId(promotionId).stream()
                .map(org.example.toancoffeeshop.entity.Coupon::getUserId)
                .filter(java.util.Objects::nonNull)
                .collect(java.util.stream.Collectors.toSet());

        while (true) {
            org.springframework.data.domain.Page<org.example.toancoffeeshop.entity.Customer> customers;
            if (segment.getType() == org.example.toancoffeeshop.enums.SegmentType.AUTO && segment.getLoyaltyTier() != null) {
                customers = customerRepository.findByLoyaltyTier(segment.getLoyaltyTier(), org.springframework.data.domain.PageRequest.of(page, size));
            } else {
                customers = segmentRepository.findCustomersBySegmentId(segmentId, org.springframework.data.domain.PageRequest.of(page, size));
            }
            if (customers == null || customers.getTotalElements() == 0) break;

            java.util.List<org.example.toancoffeeshop.entity.Coupon> toSave = new java.util.ArrayList<>();
            for (org.example.toancoffeeshop.entity.Customer c : customers.getContent()) {
                if (promotion.getMaxQuantity() != null && promotion.getCurrentQuantity() >= promotion.getMaxQuantity()) {
                    promotionRepository.save(promotion);
                    couponRepository.saveAll(toSave);
                    return;
                }

                // avoid duplicate coupon for same user/promotion
                if (existingUserIds.contains(c.getId())) continue;

                String prefix = promotion.getName() != null ? promotion.getName().substring(0, Math.min(3, promotion.getName().length())).toUpperCase() : "CPN";
                String code = prefix + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

                int maxUses = promotion.getMaxUsesPerCustomer() != null ? promotion.getMaxUsesPerCustomer() : 1;
                org.example.toancoffeeshop.entity.Coupon coupon = org.example.toancoffeeshop.entity.Coupon.builder()
                        .code(code)
                        .promotion(promotion)
                        .userId(c.getId())
                        .maxUses(maxUses)
                        .timesUsed(0)
                        .status("ACTIVE")
                        .active(true)
                        .value(promotion.getDiscountValue())
                        .build();
                toSave.add(coupon);
                existingUserIds.add(c.getId());
                created++;
                promotion.setCurrentQuantity(promotion.getCurrentQuantity() + 1);
            }

            if (!toSave.isEmpty()) {
                couponRepository.saveAll(toSave);
                promotionRepository.save(promotion);
            }

            if (!customers.hasNext()) break;
            page++;
        }

        if (created > 0) {
            promotionRepository.save(promotion);
        }
    }
}
