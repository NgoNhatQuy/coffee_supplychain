package org.example.toancoffeeshop.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.example.toancoffeeshop.enums.Gender;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerResponse {
    private Long id;
    private String fullName;
    private String email;
    private String phone;
    private String address;
//    private LocalDate dateOfBirth;
//    private Gender gender;
    private Boolean isActive;
    private LoyaltyResponse loyalty;
    private Set<String> segments;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
