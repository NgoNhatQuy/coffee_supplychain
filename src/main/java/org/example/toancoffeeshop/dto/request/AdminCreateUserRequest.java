package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.util.Set;

@Data
public class AdminCreateUserRequest {

    @NotBlank(message = "Họ tên không được để trống")
    private String fullName;

    @NotBlank(message = "Email không được để trống")
    @Email(message = "Email không hợp lệ")
    private String email;

    @NotBlank(message = "Mật khẩu không được để trống")
    @Size(min = 8, message = "Mật khẩu phải ít nhất 8 ký tự")
    private String password;

    @Pattern(
            regexp = "^0[0-9]{9,10}$",
            message = "Số điện thoại phải bắt đầu bằng 0 và có 10-11 chữ số"
    )
    private String phone;

    private String address;

    // Admin chỉ định role luôn, VD: ["ROLE_MANAGER", "ROLE_STAFF"]
    @NotEmpty(message = "Phải chọn ít nhất 1 role")
    private Set<String> roleNames;
}
