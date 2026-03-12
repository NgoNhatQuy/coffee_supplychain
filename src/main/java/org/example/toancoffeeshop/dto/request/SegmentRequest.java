package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import org.example.toancoffeeshop.enums.LoyaltyTier;
import org.example.toancoffeeshop.enums.SegmentType;

@Data
public class SegmentRequest {

    @NotBlank(message = "Tên segment không được để trống")
    private String name;

    private String description;

    @NotNull(message = "Loại segment không được để trống")
    private SegmentType type;

    // Bắt buộc nếu type = AUTO
    private LoyaltyTier loyaltyTier;
}
