package org.example.toancoffeeshop.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductIngredientResponse {
    private String ingredientId;
    private String ingredientName;
    private Double quantity;
    private String unit;
    private Double costPerUnit;
    private Double totalCost;
    private LocalDateTime createdAt;
}
