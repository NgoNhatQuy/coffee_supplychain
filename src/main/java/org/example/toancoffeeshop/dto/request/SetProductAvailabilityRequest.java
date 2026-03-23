package org.example.toancoffeeshop.dto.request;

import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SetProductAvailabilityRequest {
    private Boolean isAvailable;
    private LocalDateTime availableFrom;
    private LocalDateTime availableUntil;
    private Boolean autoUnavailableWhenOutOfStock;
}
