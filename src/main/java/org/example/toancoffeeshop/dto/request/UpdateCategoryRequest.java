package org.example.toancoffeeshop.dto.request;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateCategoryRequest {
    private String name;
    private String slug;
    private String description;
    private String imageUrl;
    private String parentId;
    private Integer displayOrder;
    private Boolean isActive;
}
