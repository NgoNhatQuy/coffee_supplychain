package org.example.toancoffeeshop.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductAvailabilityResponse {
    private String id;
    private String productId;
    private String franchiseId;
    private Boolean isAvailable;
    private Double priceOverride;
    private LocalDateTime availableFrom;
    private LocalDateTime availableUntil;
    private Boolean autoUnavailableWhenOutOfStock;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
