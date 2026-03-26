package org.example.toancoffeeshop.dto.request;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.Data;
import org.example.toancoffeeshop.enums.DiscountType;
import org.example.toancoffeeshop.enums.PromotionStatus;

import java.time.LocalDateTime;

@Data
public class PromotionRequest {
    @JsonAlias("name")
    private String name;

    @JsonAlias({"type", "discountType", "discount_type"})
    private DiscountType discountType;

    @JsonAlias({"value", "discountValue", "discount_value"})
    private Double discountValue;

    @JsonAlias({"max_uses_total", "maxQuantity", "max_quantity"})
    private Integer maxQuantity;

    @JsonAlias({"start_date", "startDate"})
    private LocalDateTime startDate;

    @JsonAlias({"end_date", "endDate"})
    private LocalDateTime endDate;

    @JsonAlias({"min_order_amount", "minOrderAmount"})
    private Double minOrderAmount;

    @JsonAlias({"min_quantity", "minQuantity"})
    private Integer minQuantity;

    @JsonAlias({"applicable_products", "applicableProductIds", "applicable_product_ids"})
    private String applicableProductIds;

    @JsonAlias({"applicable_categories", "applicableCategoryIds", "applicable_category_ids"})
    private String applicableCategoryIds;

    @JsonAlias({"max_uses_per_customer", "maxUsesPerCustomer"})
    private Integer maxUsesPerCustomer;

    @JsonAlias({"max_discount_amount", "maxDiscountAmount"})
    private Double maxDiscountAmount;

    @JsonAlias("status")
    private PromotionStatus status;
}
