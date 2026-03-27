package org.example.toancoffeeshop.dto.response;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductResponse {
    private String id;
    private String name;
    private String sku;
    private String description;
    private Double price;
    private CategoryResponse category;
    private Boolean isAvailable;
    private Integer preparationTime;
    private String status;
    private BigDecimal totalIngredientCost;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    @Builder.Default
    private List<ProductIngredientResponse> ingredients = new ArrayList<>();
    @Builder.Default
    private List<ProductImageResponse> images = new ArrayList<>();
}
