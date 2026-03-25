package org.example.toancoffeeshop.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PromotionStatsResponse {
    private long sent;
    private long clicks;
    private long redemptions;
    private double revenue;
}
