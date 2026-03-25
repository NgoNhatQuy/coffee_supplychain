package org.example.toancoffeeshop.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Set;

/**
 * Response DTO for loyalty tier information (Story 23 AC 23.2)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TierResponse {

    private Long id;
    private String name;
    private Integer minPoints;
    private Integer maxPoints;
    private Integer level;
    private String description;
    private Boolean inheritFromLowerTiers;
    private Boolean isActive;
    private Set<TierBenefitResponse> benefits;
}
