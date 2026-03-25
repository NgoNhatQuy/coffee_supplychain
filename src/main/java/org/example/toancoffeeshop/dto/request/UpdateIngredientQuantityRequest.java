package org.example.toancoffeeshop.dto.request;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateIngredientQuantityRequest {
    private Double quantity;
    private String unit;
}
