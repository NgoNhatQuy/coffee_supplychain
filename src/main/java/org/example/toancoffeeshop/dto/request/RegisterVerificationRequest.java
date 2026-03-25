package org.example.toancoffeeshop.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class RegisterVerificationRequest {

    @Email
    @NotBlank
    private String email;
}