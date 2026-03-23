package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request DTO for creating or updating a loyalty tier (Story 23 AC 23.2)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TierRequest {

    // AC 23.2: Tier name
    @NotBlank(message = "Tier name is required")
    @Size(min = 1, max = 50, message = "Tier name must be between 1 and 50 characters")
    private String name;

    // AC 23.2 & 23.4: min_points validation
    @NotNull(message = "Min points is required")
    @Min(value = 0, message = "Min points cannot be negative")
    private Integer minPoints;

    // AC 23.2 & 23.4: max_points validation
    @NotNull(message = "Max points is required")
    @Min(value = 0, message = "Max points cannot be negative")
    private Integer maxPoints;

    @NotNull(message = "Tier level is required")
    @Min(value = 0, message = "Tier level cannot be negative")
    private Integer level;

    private String description;

    private Boolean inheritFromLowerTiers;

    private Boolean isActive;

    // AC 23.4 Validation: min_points <= max_points
    @AssertTrue(message = "Min points must be less than or equal to max points")
    private boolean isValidRange() {
        if (minPoints != null && maxPoints != null) {
            return minPoints <= maxPoints;
        }
        return true;
    }
}
