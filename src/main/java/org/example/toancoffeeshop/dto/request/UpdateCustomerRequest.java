package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import lombok.Data;
import org.example.toancoffeeshop.enums.Gender;

import java.time.LocalDate;

@Data
public class UpdateCustomerRequest {
    private String fullName;

    @Email(message = "Email không hợp lệ")
    private String email;

    @Pattern(regexp = "^[0-9]{10,11}$", message = "Số điện thoại không hợp lệ")
    private String phone;

    private String address;
    private LocalDate dateOfBirth;
//    private Gender gender;
}
