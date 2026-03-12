package org.example.toancoffeeshop.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.example.toancoffeeshop.enums.LoyaltyTier;
import org.example.toancoffeeshop.enums.SegmentType;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SegmentResponse {
    private Long id;
    private String name;
    private String description;
    private SegmentType type;
    private LoyaltyTier loyaltyTier;
    private long customerCount;
    private LocalDateTime createdAt;
}
