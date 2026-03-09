package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.Set;

@Data
public class AssignRoleRequest {
    @NotEmpty(message = "Danh sách role ID không được để trống")
    private Set<Long> roleIds;
}
