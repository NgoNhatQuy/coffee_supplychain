package org.example.toancoffeeshop.dto.request;

import lombok.Data;
import org.example.toancoffeeshop.enums.DiscountType;

import java.time.LocalDateTime;

@Data
public class PromotionRequest {
    private String name;
    private DiscountType discountType;
    private Double discountValue;
    private Integer maxQuantity;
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
