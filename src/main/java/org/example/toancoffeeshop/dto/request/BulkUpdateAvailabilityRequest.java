package org.example.toancoffeeshop.dto.request;

import lombok.*;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BulkUpdateAvailabilityRequest {
    private List<String> productIds;
    private Boolean isAvailable;
}
