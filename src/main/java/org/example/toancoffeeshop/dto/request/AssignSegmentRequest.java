package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.Set;

@Data
public class AssignSegmentRequest {
    @NotEmpty(message = "Danh sách customer ID không được để trống")
    private Set<Long> customerIds;
}
