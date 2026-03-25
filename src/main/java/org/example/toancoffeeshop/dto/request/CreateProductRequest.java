package org.example.toancoffeeshop.dto.request;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateProductRequest {
    private String name;
    private String sku;
    private String description;
    private Double price;
    private String categoryId;
    private Boolean isAvailable;
    private Integer preparationTime;
}
