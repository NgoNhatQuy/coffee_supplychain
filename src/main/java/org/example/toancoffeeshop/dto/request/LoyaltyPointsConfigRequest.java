package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for configuring loyalty points earning rules (Story 23 AC 23.1 & 23.3)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoyaltyPointsConfigRequest {

    // AC 23.1: points_per_currency validation
    @NotNull(message = "Points per currency is required")
    @Min(value = 1, message = "Points per currency must be greater than 0")
    private Integer pointsPerCurrency;

    // AC 23.1: min_order_amount
    @NotNull(message = "Min order amount is required")
    @Min(value = 0, message = "Min order amount cannot be negative")
    private Integer minOrderAmount;

    // AC 23.1: excluded_categories
    private String excludedCategories;

    // AC 23.3 & 23.4: expiration_months validation
    @NotNull(message = "Expiration months is required")
    @Min(value = 1, message = "Expiration months must be at least 1")
    private Integer expirationMonths;

    // AC 23.3: evaluation_period_months
    @NotNull(message = "Evaluation period months is required")
    @Min(value = 1, message = "Evaluation period months must be at least 1")
    private Integer evaluationPeriodMonths;

    private Boolean isActive;
}
