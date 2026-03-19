package org.example.toancoffeeshop.dto.response;

import lombok.Data;
import java.util.List;

@Data
public class PreviewReachResponse {
    private long totalCustomers;
    private List<SegmentResponse> segments;
}
