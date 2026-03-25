package org.example.toancoffeeshop.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Response DTO for loyalty configuration (Story 23 AC 23.5)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoyaltyConfigResponse {

    private Long id;
    private Integer pointsPerCurrency;
    private Integer minOrderAmount;
    private String excludedCategories;
    private Integer expirationMonths;
    private Integer evaluationPeriodMonths;
    private Boolean isActive;
    private LocalDateTime lastUpdated;
}
