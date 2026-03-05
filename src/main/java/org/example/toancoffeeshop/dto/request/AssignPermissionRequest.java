package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.Set;

@Data
public class AssignPermissionRequest {
    @NotNull(message = "Danh sách permission không được null")
    private Set<Long> permissionIds;
}
