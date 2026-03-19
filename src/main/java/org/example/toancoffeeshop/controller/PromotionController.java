package org.example.toancoffeeshop.controller;

import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.dto.request.CouponGenerateRequest;
import org.example.toancoffeeshop.dto.request.PromotionRequest;
import org.example.toancoffeeshop.entity.Coupon;
import org.example.toancoffeeshop.entity.Promotion;
import org.example.toancoffeeshop.service.PromotionService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/promotions")
@RequiredArgsConstructor
public class PromotionController {

    private final PromotionService promotionService;

    @GetMapping
    public ResponseEntity<Page<Promotion>> getPromotions(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "type", required = false) String type
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Promotion> result = promotionService.getAllPromotions(status, type, pageable);
        return ResponseEntity.ok(result);
    }

    @PostMapping
    public ResponseEntity<Promotion> createPromotion(@RequestBody PromotionRequest request) {
        Promotion p = new Promotion();
        p.setName(request.getName());
        p.setDiscountType(request.getDiscountType());
        p.setDiscountValue(request.getDiscountValue() != null ? request.getDiscountValue() : 0);
        p.setMaxQuantity(request.getMaxQuantity());
        p.setMinOrderAmount(request.getMinOrderAmount());
        p.setMinQuantity(request.getMinQuantity());
        p.setApplicableCategoryIds(request.getApplicableCategoryIds());
        p.setApplicableProductIds(request.getApplicableProductIds());
        p.setMaxUsesPerCustomer(request.getMaxUsesPerCustomer());
        p.setMaxDiscountAmount(request.getMaxDiscountAmount());
        p.setStartDate(request.getStartDate());
        p.setEndDate(request.getEndDate());
        p.setStatus(request.getStatus());
        Promotion created = promotionService.createPromotion(p);
        return ResponseEntity.ok(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Promotion> updatePromotion(@PathVariable Long id, @RequestBody PromotionRequest request) {
        Promotion updated = promotionService.updatePromotion(id, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePromotion(@PathVariable Long id) {
        promotionService.deletePromotion(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/stats")
    public ResponseEntity<?> getStats(@PathVariable Long id) {
        return ResponseEntity.ok(promotionService.getPromotionStats(id));
    }

    @PostMapping("/{promotionId}/segments/{segmentId}/apply")
    public ResponseEntity<Void> applyToSegment(@PathVariable Long promotionId, @PathVariable Long segmentId) {
        promotionService.applyPromotionToSegment(promotionId, segmentId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/coupons/generate")
    public ResponseEntity<List<Coupon>> generateCoupons(@RequestBody CouponGenerateRequest req) {
        List<Coupon> coupons = promotionService.generateCoupons(req);
        return ResponseEntity.ok(coupons);
    }
}
