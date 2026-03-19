package org.example.toancoffeeshop.service.impl;

import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.dto.request.CouponGenerateRequest;
import org.example.toancoffeeshop.dto.request.PromotionRequest;
import org.example.toancoffeeshop.entity.Coupon;
import org.example.toancoffeeshop.entity.Promotion;
import org.example.toancoffeeshop.enums.DiscountType;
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
import java.util.ArrayList;
import java.util.List;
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
        promotion.setCurrentQuantity(0);
        promotion.setCreatedAt(LocalDateTime.now());
        if (promotion.getStatus() == null) {
            promotion.setStatus("ACTIVE");
        }
        validatePromotion(promotion);
        return promotionRepository.save(promotion);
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
    @Transactional
    public List<Coupon> generateCoupons(CouponGenerateRequest request) {
        Promotion promotion = promotionRepository.findById(request.getPromotionId())
                .orElseThrow(() -> new ResourceNotFoundException("Promotion not found"));

        int quantity = request.getQuantity() != null ? request.getQuantity() : 1;

        if (promotion.getMaxQuantity() != null && promotion.getCurrentQuantity() + quantity > promotion.getMaxQuantity()) {
            throw new BadRequestException("Cannot generate coupons. Exceeds maximum quantity.");
        }

        List<Coupon> newCoupons = new ArrayList<>();
        for (int i = 0; i < quantity; i++) {
            String code;
            if (request.getCode() != null && quantity == 1) {
                code = request.getCode();
            } else {
                String prefix = request.getPrefix() != null ? request.getPrefix() : promotion.getName().substring(0, Math.min(3, promotion.getName().length())).toUpperCase();
                code = prefix + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            }
            
            Coupon coupon = Coupon.builder()
                    .code(code)
                    .promotion(promotion)
                    .maxUses(request.getMaxUsesPerCode() != null ? request.getMaxUsesPerCode() : (request.getMaxUses() != null ? request.getMaxUses() : 1))
                    .timesUsed(0)
                    .status("ACTIVE")
                    .active(true)
                    .value(promotion.getDiscountValue())
                    .build();
            newCoupons.add(coupon);
        }

        promotion.setCurrentQuantity(promotion.getCurrentQuantity() + quantity);
        promotionRepository.save(promotion);
        return couponRepository.saveAll(newCoupons);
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
        return promotionRepository.findAllByStatusAndType(status, discountType, pageable);
    }

    @Override
    public Promotion getPromotionById(Long id) {
        return promotionRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Promotion not found"));
    }

    @Override
    public Promotion updatePromotion(Long id, PromotionRequest request) {
        Promotion promotion = getPromotionById(id);
        if ("ACTIVE".equals(promotion.getStatus())) {
            if (request.getEndDate() != null) {
                if (request.getEndDate().isBefore(promotion.getEndDate())) {
                     throw new BadRequestException("Cannot shorten end date of active promotion");
                }
                promotion.setEndDate(request.getEndDate());
                return promotionRepository.save(promotion);
            }
            if (request.getStatus() != null) {
                promotion.setStatus(request.getStatus());
                return promotionRepository.save(promotion);
            }
            throw new BadRequestException("Cannot update ACTIVE promotion except end_date extension or status change");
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

        validatePromotion(promotion);
        return promotionRepository.save(promotion);
    }

    @Override
    public void deletePromotion(Long id) {
        Promotion promotion = getPromotionById(id);
        if ("ACTIVE".equals(promotion.getStatus())) {
            throw new BadRequestException("Cannot delete active promotion");
        }
        promotion.setStatus("DELETED");
        promotionRepository.save(promotion);
    }

    @Override
    public void activatePromotion(Long id) {
        Promotion promotion = getPromotionById(id);
        promotion.setStatus("ACTIVE");
        promotionRepository.save(promotion);
    }

    @Override
    public void deactivatePromotion(Long id) {
        Promotion promotion = getPromotionById(id);
        promotion.setStatus("INACTIVE");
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
    public void applyPromotionToSegment(Long promotionId, Long segmentId) {
        Promotion promotion = getPromotionById(promotionId);
        org.example.toancoffeeshop.entity.Segment segment = segmentRepository.findById(segmentId)
                .orElseThrow(() -> new org.example.toancoffeeshop.exception.BadRequestException("Segment not found"));

        int page = 0;
        int size = 100;
        while (true) {
            org.springframework.data.domain.Page<org.example.toancoffeeshop.entity.Customer> customers =
                    segmentRepository.findCustomersBySegmentId(segmentId, org.springframework.data.domain.PageRequest.of(page, size));
            if (customers == null || customers.getTotalElements() == 0) break;

            java.util.List<org.example.toancoffeeshop.entity.Coupon> toSave = new java.util.ArrayList<>();
            for (org.example.toancoffeeshop.entity.Customer c : customers.getContent()) {
                if (promotion.getMaxQuantity() != null && promotion.getCurrentQuantity() >= promotion.getMaxQuantity()) {
                    promotionRepository.save(promotion);
                    return;
                }
                String prefix = promotion.getName() != null ? promotion.getName().substring(0, Math.min(3, promotion.getName().length())).toUpperCase() : "CPN";
                String code = prefix + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
                org.example.toancoffeeshop.entity.Coupon coupon = org.example.toancoffeeshop.entity.Coupon.builder()
                    .code(code)
                    .promotion(promotion)
                    .userId(c.getId())
                    .maxUses(1)
                    .timesUsed(0)
                    .status("ACTIVE")
                    .active(true)
                        .value(promotion.getDiscountValue())
                    .build();
                toSave.add(coupon);
                promotion.setCurrentQuantity(promotion.getCurrentQuantity() + 1);
            }
            couponRepository.saveAll(toSave);
            promotionRepository.save(promotion);
            if (!customers.hasNext()) break;
            page++;
        }
    }
}
