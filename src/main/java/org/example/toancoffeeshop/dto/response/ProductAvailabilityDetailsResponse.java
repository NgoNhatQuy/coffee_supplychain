package org.example.toancoffeeshop.dto.response;

import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductAvailabilityDetailsResponse {
    private Boolean global;
    @Builder.Default
    private List<FranchiseAvailability> franchises = new ArrayList<>();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FranchiseAvailability {
        private String franchiseId;
        private Boolean isAvailable;
        private Double priceOverride;
    }
}
