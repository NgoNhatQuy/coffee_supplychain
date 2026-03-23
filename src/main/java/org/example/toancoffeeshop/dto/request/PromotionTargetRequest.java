package org.example.toancoffeeshop.dto.request;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.Data;
import java.util.List;

@Data
public class PromotionTargetRequest {
    @JsonAlias({"segment_ids", "segmentIds"})
    private List<Long> segmentIds;

    @JsonAlias("mode")
    private String mode; // INCLUSIVE or EXCLUSIVE
}
