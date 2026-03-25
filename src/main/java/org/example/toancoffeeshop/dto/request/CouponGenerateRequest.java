package org.example.toancoffeeshop.dto.request;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CouponGenerateRequest {
    private Long promotionId;
    private Integer quantity;
    private String code;
    private String prefix;
    private Integer maxUsesPerCode;
    private Integer maxUses;
}
