package org.example.toancoffeeshop.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.example.toancoffeeshop.enums.LoyaltyTier;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoyaltyResponse {

    private Long loyaltyId;
    private Long customerId;
    private Integer points;
    private LoyaltyTier tier;
    private String tierDisplayName;
    private double discountPercent;
    private BigDecimal totalSpent;
    private int pointsToNextTier;

}