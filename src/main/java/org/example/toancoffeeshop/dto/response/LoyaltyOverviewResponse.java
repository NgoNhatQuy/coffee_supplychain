package org.example.toancoffeeshop.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Response DTO for loyalty overview report (Story 25 AC 25.1)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoyaltyOverviewResponse {

    private Long totalMembers;
    private Long activeMembers;
    private Long totalPointsIssued;
    private Long totalPointsRedeemed;
    private Long totalPointsExpired;
}
