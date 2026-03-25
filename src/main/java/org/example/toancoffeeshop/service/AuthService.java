package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.request.*;
import org.example.toancoffeeshop.dto.response.AuthResponse;
import org.example.toancoffeeshop.dto.response.UserResponse;
import org.springframework.web.multipart.MultipartFile;

public interface AuthService {
    void requestRegistrationVerification(String email);
    boolean isRegistrationEmailVerified(String email);
    UserResponse register(RegisterRequest request);
    UserResponse adminCreateUser(AdminCreateUserRequest request);
    AuthResponse login(LoginRequest request);
    void logout(String refreshToken);
    AuthResponse refreshToken(String refreshToken);
    UserResponse getCurrentUserProfile(String email);
    void changePassword(String email, ChangePasswordRequest request);
//    UserResponse updateAccount(String email, UpdateAccountRequest request);
    void forgotPassword(ForgotPasswordRequest request);
    void resetPassword(ResetPasswordRequest request);
    void verifyEmail(String token);
    void resendVerificationEmail(String email);
    UserResponse updateAccountWithFile(String email,
                                       String fullName,
                                       String phone,
                                       String address,
                                       MultipartFile avatarFile);
}
