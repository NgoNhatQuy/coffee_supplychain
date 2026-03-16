package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import org.example.toancoffeeshop.enums.LoyaltyTier;

@Data
public class UpdateCustomerLoyaltyRequest {

    @NotNull(message = "Loyalty tier không được để trống")
    private LoyaltyTier tier;
}
