package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ChangePasswordRequest {

    @NotBlank(message = "Current password không được trống")
    private String currentPassword;

    @NotBlank(message = "New password không được trống")
    private String newPassword;

    @NotBlank(message = "Confirm password không được trống")
    private String confirmPassword;
}
