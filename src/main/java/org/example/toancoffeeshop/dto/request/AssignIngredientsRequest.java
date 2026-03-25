package org.example.toancoffeeshop.dto.request;

import lombok.*;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssignIngredientsRequest {
    private List<IngredientItem> ingredients;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class IngredientItem {
        private String ingredientId;
        private Double quantity;
        private String unit;
    }
}
