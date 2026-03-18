package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class RegisterRequest {

    @NotBlank(message = "Full name không được trống")
    @Size(max = 100, message = "Full name tối đa 100 ký tự")
    private String fullName;

    @NotBlank(message = "Email không được trống")
    @Email(message = "Email không hợp lệ")
    private String email;

    @NotBlank(message = "Password không được trống")
    private String password;

    @NotBlank(message = "Confirm password không được trống")
    private String confirmPassword;

    @Pattern(
            regexp = "^0[0-9]{9,10}$",
            message = "Số điện thoại phải bắt đầu bằng 0 và có 10-11 chữ số"
    )
    private String phone;

    @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
    private String address;
}