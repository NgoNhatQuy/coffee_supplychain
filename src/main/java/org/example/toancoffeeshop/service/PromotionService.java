package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.request.CouponGenerateRequest;
import org.example.toancoffeeshop.dto.request.PromotionRequest;
import org.example.toancoffeeshop.entity.Coupon;
import org.example.toancoffeeshop.entity.Promotion;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface PromotionService {
    Promotion createPromotion(Promotion promotion);
    List<Coupon> generateCoupons(CouponGenerateRequest request);
    Page<Promotion> getAllPromotions(String status, String type, Pageable pageable);
    Promotion getPromotionById(Long id);
    Promotion updatePromotion(Long id, PromotionRequest request);
    void deletePromotion(Long id);
    void activatePromotion(Long id);
    void deactivatePromotion(Long id);
    org.example.toancoffeeshop.dto.response.PromotionStatsResponse getPromotionStats(Long id);
        java.util.Set<org.example.toancoffeeshop.dto.response.SegmentResponse> getTargetSegments(Long promotionId);
        void assignTargetSegments(Long promotionId, org.example.toancoffeeshop.dto.request.PromotionTargetRequest request);
        void removeTargetSegment(Long promotionId, Long segmentId);
        org.example.toancoffeeshop.dto.response.PreviewReachResponse previewReach(Long promotionId);
        void applyPromotionToSegment(Long promotionId, Long segmentId);
}
