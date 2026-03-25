package org.example.toancoffeeshop.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductImageResponse {
    private String id;
    private String imageUrl;
    private String thumbnailUrl;
    private String mediumUrl;
    private String largeUrl;
    private Integer imageOrder;
    private Boolean isPrimary;
    private String fileName;
    private Integer fileSize;
    private LocalDateTime createdAt;
}
