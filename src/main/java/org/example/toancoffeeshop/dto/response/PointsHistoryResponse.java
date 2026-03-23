package org.example.toancoffeeshop.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.example.toancoffeeshop.enums.PointsAdjustmentType;

import java.time.LocalDateTime;

/**
 * Response DTO for points adjustment history (Story 24 AC 24.3)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PointsHistoryResponse {

    private Long id;
    private Long loyaltyAccountId;
    private PointsAdjustmentType adjustmentType;
    private Integer pointsAmount;
    private Integer previousBalance;
    private Integer newBalance;
    private String reason;
    private String adjustedBy;
    private Long orderId;
    private LocalDateTime createdAt;
}
