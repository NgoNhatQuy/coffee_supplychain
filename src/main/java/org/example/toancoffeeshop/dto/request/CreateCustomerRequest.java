package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;
import org.example.toancoffeeshop.enums.Gender;

import java.time.LocalDate;

@Data
public class CreateCustomerRequest {

    @NotBlank(message = "Họ tên không được để trống")
    private String fullName;

    @Email(message = "Email không hợp lệ")
    private String email;

    @Pattern(
            regexp = "^0[0-9]{9,10}$",
            message = "Số điện thoại phải bắt đầu bằng 0 và có 10-11 chữ số"
    )
    private String phone;

    private String address;
//    private LocalDate dateOfBirth;
//    private Gender gender;

    private Long segmentId;
}
