package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.example.toancoffeeshop.enums.BenefitType;

/**
 * Request DTO for creating or updating tier benefits (Story 26 AC 26.1 & 26.3)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TierBenefitRequest {

    // AC 26.1: type (DISCOUNT, FREE_SHIPPING, EXCLUSIVE_ACCESS, BONUS_POINTS, GIFT)
    @NotNull(message = "Benefit type is required")
    private BenefitType type;

    // AC 26.1 & 26.6: value validation
    @NotNull(message = "Benefit value is required")
    @Min(value = 0, message = "Benefit value cannot be negative")
    private Double value;

    private String description;

    private Boolean isActive;
}
