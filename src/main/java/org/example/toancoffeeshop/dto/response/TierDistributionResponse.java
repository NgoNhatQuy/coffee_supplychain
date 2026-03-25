package org.example.toancoffeeshop.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Response DTO for tier distribution in reports (Story 25 AC 25.2)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TierDistributionResponse {

    private String tier;
    private Long count;
    private Double percentage;
}
