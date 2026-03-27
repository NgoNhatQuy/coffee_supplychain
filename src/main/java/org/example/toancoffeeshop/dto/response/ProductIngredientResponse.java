package org.example.toancoffeeshop.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.*;

import java.math.BigDecimal;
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

    @JsonFormat(shape = JsonFormat.Shape.STRING)
    private BigDecimal costPerUnit;

    @JsonFormat(shape = JsonFormat.Shape.STRING)
    private BigDecimal totalCost;

    private LocalDateTime createdAt;
}