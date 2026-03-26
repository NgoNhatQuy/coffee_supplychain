package org.example.toancoffeeshop.controller;

import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.entity.Coupon;
import org.example.toancoffeeshop.entity.Customer;
import org.example.toancoffeeshop.entity.Promotion;
import org.example.toancoffeeshop.enums.PromotionStatus;
import org.example.toancoffeeshop.enums.SegmentType;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.exception.ConflictException;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.repository.CouponRepository;
import org.example.toancoffeeshop.repository.CustomerRepository;
import org.example.toancoffeeshop.repository.PromotionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/api/coupons", "/coupons"})
@RequiredArgsConstructor
public class CouponController {

    private static final Pattern COUPON_PATTERN = Pattern.compile("^[A-Z0-9-]+$");

    private final CouponRepository couponRepository;
    private final PromotionRepository promotionRepository;
    private final CustomerRepository customerRepository;

    @PostMapping
    @Transactional
    @PreAuthorize("hasAnyAuthority('COUPON:CREATE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<Coupon> createCoupon(@RequestBody Map<String, Object> body) {
        Long promotionId = toLong(firstPresent(body, "promotion_id", "promotionId"));
        if (promotionId == null) throw new BadRequestException("promotion_id is required");

        Promotion promotion = promotionRepository.findById(promotionId)
                .orElseThrow(() -> new ResourceNotFoundException("Promotion not found"));

        String code = body.get("code") == null ? generateCode("CPN") : String.valueOf(body.get("code")).toUpperCase(Locale.ROOT);
        validateCode(code);
        if (couponRepository.existsByCode(code)) {
            throw new ConflictException("Coupon code already exists");
        }

        Integer maxUses = toInt(firstPresent(body, "max_uses", "maxUses"));
        if (maxUses == null) maxUses = 1;

        if (promotion.getMaxQuantity() != null && promotion.getCurrentQuantity() >= promotion.getMaxQuantity()) {
            throw new BadRequestException("Cannot generate coupons. Exceeds maximum quantity.");
        }

        Coupon coupon = Coupon.builder()
                .code(code)
                .promotion(promotion)
                .maxUses(maxUses)
                .timesUsed(0)
                .status("ACTIVE")
                .active(true)
                .value(promotion.getDiscountValue())
                .build();

        Coupon saved = couponRepository.save(coupon);
        promotion.setCurrentQuantity((promotion.getCurrentQuantity() == null ? 0 : promotion.getCurrentQuantity()) + 1);
        promotionRepository.save(promotion);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping("/bulk")
    @Transactional
    @PreAuthorize("hasAnyAuthority('COUPON:CREATE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<List<Coupon>> bulkCreate(@RequestBody Map<String, Object> body) {
        Long promotionId = toLong(firstPresent(body, "promotion_id", "promotionId"));
        if (promotionId == null) throw new BadRequestException("promotion_id is required");
        Integer quantity = toInt(body.get("quantity"));
        if (quantity == null || quantity <= 0) throw new BadRequestException("quantity must be > 0");
        String prefix = body.get("prefix") == null ? "PROMO" : String.valueOf(body.get("prefix")).toUpperCase(Locale.ROOT);
        Integer maxUsesPerCode = toInt(firstPresent(body, "max_uses_per_code", "maxUsesPerCode"));
        if (maxUsesPerCode == null) maxUsesPerCode = 1;

        Promotion promotion = promotionRepository.findById(promotionId)
                .orElseThrow(() -> new ResourceNotFoundException("Promotion not found"));

        int current = promotion.getCurrentQuantity() == null ? 0 : promotion.getCurrentQuantity();
        if (promotion.getMaxQuantity() != null && current + quantity > promotion.getMaxQuantity()) {
            throw new BadRequestException("Cannot generate coupons. Exceeds maximum quantity.");
        }

        List<Coupon> toSave = new ArrayList<>();
        for (int i = 0; i < quantity; i++) {
            String code;
            do {
                code = generateCode(prefix);
            } while (couponRepository.existsByCode(code));

            toSave.add(Coupon.builder()
                    .code(code)
                    .promotion(promotion)
                    .maxUses(maxUsesPerCode)
                    .timesUsed(0)
                    .status("ACTIVE")
                    .active(true)
                    .value(promotion.getDiscountValue())
                    .build());
        }

        List<Coupon> saved = couponRepository.saveAll(toSave);
        promotion.setCurrentQuantity(current + quantity);
        promotionRepository.save(promotion);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('COUPON:READ','ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<Page<Map<String, Object>>> getCoupons(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "promotion_id", required = false) Long promotionId,
            @RequestParam(value = "promotionId", required = false) Long promotionIdCamel,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "code", required = false) String code,
            @RequestParam(value = "sort_by", defaultValue = "created_at") String sortBy,
            @RequestParam(value = "sort_dir", defaultValue = "desc") String sortDir
    ) {
        Long filterPromotionId = promotionId != null ? promotionId : promotionIdCamel;
        List<Coupon> coupons = couponRepository.findAll();
        String statusNorm = status == null ? null : status.toUpperCase(Locale.ROOT);
        String codeNorm = code == null ? null : code.toUpperCase(Locale.ROOT);

        List<Map<String, Object>> out = coupons.stream()
            .filter(c -> filterPromotionId == null || (c.getPromotion() != null && Objects.equals(c.getPromotion().getId(), filterPromotionId)))
                .filter(c -> statusNorm == null || statusNorm.equalsIgnoreCase(c.getStatus()))
                .filter(c -> codeNorm == null || (c.getCode() != null && c.getCode().toUpperCase(Locale.ROOT).contains(codeNorm)))
                .map(c -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", c.getId());
                    m.put("code", c.getCode());
                    m.put("promotion_id", c.getPromotion() == null ? null : c.getPromotion().getId());
                    m.put("user_id", c.getUserId());
                    m.put("value", c.getValue() != null
                            ? c.getValue()
                            : (c.getPromotion() == null ? null : c.getPromotion().getDiscountValue()));
                    m.put("status", c.getStatus());
                    m.put("times_used", c.getTimesUsed() == null ? 0 : c.getTimesUsed());
                    m.put("remaining_uses", (c.getMaxUses() == null ? 0 : c.getMaxUses()) - (c.getTimesUsed() == null ? 0 : c.getTimesUsed()));
                    m.put("max_uses", c.getMaxUses());
                    return m;
                })
                .sorted((m1, m2) -> {
                    Object v1 = m1.get(sortBy);
                    Object v2 = m2.get(sortBy);
                    int comparison = 0;
                    
                    if (v1 == null && v2 == null) comparison = 0;
                    else if (v1 == null) comparison = -1;
                    else if (v2 == null) comparison = 1;
                    else if (v1 instanceof Comparable && v2 instanceof Comparable) {
                        comparison = ((Comparable) v1).compareTo(v2);
                    } else {
                        comparison = String.valueOf(v1).compareTo(String.valueOf(v2));
                    }
                    
                    return "asc".equalsIgnoreCase(sortDir) ? comparison : -comparison;
                })
                .collect(Collectors.toList());
        
        int total = out.size();
        int fromIndex = Math.min(page * size, total);
        int toIndex = Math.min(fromIndex + size, total);
        List<Map<String, Object>> pageContent = out.subList(fromIndex, toIndex);
        
        Page<Map<String, Object>> result = new PageImpl<>(pageContent, PageRequest.of(page, size), total);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/validate")
    @PreAuthorize("hasAnyAuthority('COUPON:READ','ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF','ROLE_CUSTOMER','ROLE_USER')")
    public ResponseEntity<Map<String, Object>> validateCoupon(@RequestBody Map<String, Object> body) {
        String code = String.valueOf(body.getOrDefault("code", "")).toUpperCase(Locale.ROOT).trim();
        if (code.isEmpty()) throw new BadRequestException("code is required");

        Coupon coupon = couponRepository.findByCode(code)
                .orElseThrow(() -> new ResourceNotFoundException("Coupon not found"));

        Promotion promotion = coupon.getPromotion();
        if (coupon.getActive() == null || !coupon.getActive() || !"ACTIVE".equalsIgnoreCase(coupon.getStatus())) {
            throw new BadRequestException("Coupon is not active");
        }
        if (coupon.getMaxUses() != null && (coupon.getTimesUsed() == null ? 0 : coupon.getTimesUsed()) >= coupon.getMaxUses()) {
            throw new BadRequestException("Coupon usage limit exceeded");
        }

        LocalDateTime now = LocalDateTime.now();
        boolean promotionActiveByStatus = PromotionStatus.ACTIVE.equals(promotion.getStatus());
        if (!promotionActiveByStatus && promotion.getStartDate() != null && now.isBefore(promotion.getStartDate())) {
            throw new BadRequestException("Promotion not started");
        }
        if (promotion.getEndDate() != null && now.isAfter(promotion.getEndDate())) {
            throw new BadRequestException("Coupon expired");
        }

        Double orderAmount = toDouble(firstPresent(body, "order_amount", "orderAmount"));
        if (promotion.getMinOrderAmount() != null && orderAmount != null && orderAmount < promotion.getMinOrderAmount()) {
            throw new BadRequestException("Minimum order amount not met");
        }

        Long customerId = toLong(firstPresent(body, "customer_id", "customerId"));
        if (!promotion.getTargetSegments().isEmpty()) {
            String mode = promotion.getTargetingMode() == null ? "INCLUSIVE" : promotion.getTargetingMode().toUpperCase(Locale.ROOT);

            if (customerId == null) {
                if ("INCLUSIVE".equals(mode)) {
                    throw new BadRequestException("customer_id is required for inclusive targeted promotion");
                }
            } else {
                Customer customer = customerRepository.findById(customerId)
                        .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

                boolean inTargetedSegments = promotion.getTargetSegments().stream().anyMatch(seg -> {
                    if (seg.getType() == SegmentType.AUTO && seg.getLoyaltyTier() != null) {
                        return customer.getLoyaltyAccount() != null && seg.getLoyaltyTier() == customer.getLoyaltyAccount().getTier();
                    }
                    return customer.getSegments().stream().anyMatch(cs -> Objects.equals(cs.getId(), seg.getId()));
                });

                boolean eligible = "EXCLUSIVE".equals(mode) ? !inTargetedSegments : inTargetedSegments;
                if (!eligible) {
                    throw new BadRequestException("Customer is not eligible for this promotion");
                }
            }
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("valid", true);
        res.put("coupon_id", coupon.getId());
        res.put("code", coupon.getCode());
        res.put("promotion_id", promotion.getId());
        res.put("discount_type", promotion.getDiscountType());
        res.put("discount_value", promotion.getDiscountValue());
        res.put("times_used", coupon.getTimesUsed() == null ? 0 : coupon.getTimesUsed());
        res.put("remaining_uses", (coupon.getMaxUses() == null ? 0 : coupon.getMaxUses()) - (coupon.getTimesUsed() == null ? 0 : coupon.getTimesUsed()));
        return ResponseEntity.ok(res);
    }

    @PostMapping("/{id}/deactivate")
    @Transactional
    @PreAuthorize("hasAnyAuthority('COUPON:UPDATE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<Void> deactivateCoupon(@PathVariable Long id) {
        Coupon coupon = couponRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Coupon not found"));
        coupon.setActive(false);
        coupon.setStatus("INACTIVE");
        couponRepository.save(coupon);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    @Transactional
    @PreAuthorize("hasAnyAuthority('COUPON:DELETE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<Void> deleteCoupon(@PathVariable Long id) {
        Coupon coupon = couponRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Coupon not found"));
        coupon.setActive(false);
        coupon.setStatus("DELETED");
        couponRepository.save(coupon);
        return ResponseEntity.ok().build();
    }

    private static Object firstPresent(Map<String, Object> body, String... keys) {
        for (String key : keys) {
            if (body.containsKey(key) && body.get(key) != null) {
                return body.get(key);
            }
        }
        return null;
    }

    private static void validateCode(String code) {
        if (!COUPON_PATTERN.matcher(code).matches()) {
            throw new BadRequestException("Code format invalid");
        }
    }

    private static String generateCode(String prefix) {
        String p = prefix == null || prefix.isBlank() ? "PROMO" : prefix.toUpperCase(Locale.ROOT);
        String r = UUID.randomUUID().toString().replace("-", "").toUpperCase(Locale.ROOT);
        return p + "-" + r.substring(0, 4) + "-" + r.substring(4, 8);
    }

    private static Integer toInt(Object v) {
        if (v == null) return null;
        if (v instanceof Number n) return n.intValue();
        return Integer.parseInt(String.valueOf(v));
    }

    private static Long toLong(Object v) {
        if (v == null) return null;
        if (v instanceof Number n) return n.longValue();
        return Long.parseLong(String.valueOf(v));
    }

    private static Double toDouble(Object v) {
        if (v == null) return null;
        if (v instanceof Number n) return n.doubleValue();
        return Double.parseDouble(String.valueOf(v));
    }
}
