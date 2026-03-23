package org.example.toancoffeeshop.dto.request;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateProductRequest {
    private String name;
    private String description;
    private Double price;
    private String categoryId;
    private Boolean isAvailable;
    private Integer preparationTime;
    private String status;
}
