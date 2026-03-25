package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.example.toancoffeeshop.enums.PointsAdjustmentType;

/**
 * Request DTO for manually adjusting customer points (Story 24 AC 24.1 & 24.2)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PointsAdjustmentRequest {

    // AC 24.1 & 24.2: type (ADD or DEDUCT)
    @NotNull(message = "Adjustment type is required")
    private PointsAdjustmentType type;

    // AC 24.1, 24.2 & 24.5: amount validation
    @NotNull(message = "Points amount is required")
    @Min(value = 1, message = "Amount must be positive")
    private Integer amount;

    // AC 24.3 & 24.5: reason validation (min 10 characters)
    @NotBlank(message = "Reason is required")
    @Size(min = 10, message = "Reason must be at least 10 characters")
    private String reason;
}
