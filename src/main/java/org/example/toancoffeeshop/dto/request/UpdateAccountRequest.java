package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.hibernate.validator.constraints.URL;

@Data
public class UpdateAccountRequest {

    @Size(max = 100, message = "Họ và tên quá dài")
    private String fullName;

    @Pattern(regexp = "^[0-9]{10,11}$", message = "Định dạng số điện thoại không hợp lệ")
    private String phone;

    @URL(message = "Định dạng đường dẫn (URL) không hợp lệ")
    private String avatarUrl;

    @Size(max = 255, message = "Địa chỉ quá dài")
    private String address;
}