package org.example.toancoffeeshop.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Response DTO for loyalty engagement metrics (Story 25 AC 25.4)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoyaltyEngagementResponse {

    private Double avgPointsPerCustomer;
    private Double redemptionRate;
    private Double tierUpgradeRate;
    private Double tierDowngradeRate;
}
