package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import org.example.toancoffeeshop.enums.OrderStatus;

@Data
public class UpdateOrderStatusRequest {

    @NotNull(message = "Status không được để trống")
    private OrderStatus status;

}