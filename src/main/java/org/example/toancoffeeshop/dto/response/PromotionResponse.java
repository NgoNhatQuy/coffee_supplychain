package org.example.toancoffeeshop.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class PromotionResponse {
    private Long id;
    private String name;
    private String discountType;
    private Double discountValue;
    private Integer maxQuantity;
    private Integer currentQuantity;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Double minOrderAmount;
    private Integer minQuantity;
    private String applicableProductIds;
    private String applicableCategoryIds;
    private Integer maxUsesPerCustomer;
    private Double maxDiscountAmount;
    private String status;
}
