package org.example.toancoffeeshop.dto.request;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SetFranchiseAvailabilityRequest {
    private Boolean isAvailable;
    private Double priceOverride;
}
