package org.example.toancoffeeshop.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.example.toancoffeeshop.enums.BenefitType;

/**
 * Response DTO for tier benefit (Story 26 AC 26.2)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TierBenefitResponse {

    private Long id;
    private BenefitType type;
    private Double value;
    private String description;
    private Boolean isActive;
}
