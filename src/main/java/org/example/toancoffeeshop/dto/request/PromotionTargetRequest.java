package org.example.toancoffeeshop.dto.request;

import lombok.Data;
import java.util.List;

@Data
public class PromotionTargetRequest {
    private List<Long> segmentIds;
    private String mode; // INCLUSIVE or EXCLUSIVE
}
