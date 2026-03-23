package org.example.toancoffeeshop.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.dto.request.*;
import org.example.toancoffeeshop.dto.response.ApiResponse;
import org.example.toancoffeeshop.dto.response.AuthResponse;
import org.example.toancoffeeshop.dto.response.UserResponse;
import org.example.toancoffeeshop.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/request-registration-verification")
    public ResponseEntity<ApiResponse<Void>> requestRegistrationVerification(
            @Valid @RequestBody RegisterVerificationRequest request) {

        authService.requestRegistrationVerification(request.getEmail());

        return ResponseEntity.ok(
                ApiResponse.success("Email xác thực đã được gửi. Vui lòng kiểm tra hộp thư.")
        );
    }

    @GetMapping("/verification-status")
    public ResponseEntity<ApiResponse<Boolean>> verificationStatus(@RequestParam String email) {
        return ResponseEntity.ok(ApiResponse.success(
                "Trạng thái xác thực email",
                authService.isRegistrationEmailVerified(email)));
    }

    /**
     * POST /api/auth/register
     * Body: { fullName, email, password, phone
     * Flow: Tạo user (isVerified=false) → gửi email verify → user click link → login được
     */
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserResponse>> register(
            @Valid @RequestBody RegisterRequest request) {

        UserResponse response = authService.register(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                    "Đăng ký thành công!",
                        response));
    }

    /**
     * GET /api/auth/verify-email?token=xxx
     * User click link trong email → xác thực tài khoản
     */
    @GetMapping("/verify-email")
    public ResponseEntity<ApiResponse<Void>> verifyEmail(@RequestParam String token) {
        authService.verifyEmail(token);
        return ResponseEntity.ok(
                ApiResponse.success("Xác thực email thành công! Bạn có thể đăng nhập."));
    }

    /**
     * POST /api/auth/resend-verification?email=xxx
     * Gửi lại email xác thực nếu không nhận được
     */
    @PostMapping("/resend-verification")
    public ResponseEntity<ApiResponse<Void>> resendVerification(@RequestParam String email) {
        authService.resendVerificationEmail(email);
        return ResponseEntity.ok(ApiResponse.success("Email xác thực đã được gửi lại."));
    }

    // ════════════════════════════════════════════════════
    //  ADMIN CREATE USER
    // ════════════════════════════════════════════════════

    /**
     * POST /api/auth/admin/create-user
     * Chỉ ROLE_ADMIN mới được gọi
     * Body: { fullName, email, password, phone, address, roleNames: ["ROLE_MANAGER"] }
     * Khác register:
     *  - isVerified = true ngay (không cần verify email)
     *  - Gán role do admin chỉ định
     *  - Gửi email thông báo kèm thông tin đăng nhập
     */
    @PostMapping("/admin/create-user")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> adminCreateUser(
            @Valid @RequestBody AdminCreateUserRequest request) {

        UserResponse response = authService.adminCreateUser(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                ApiResponse.success(
                        "Tạo tài khoản thành công. Email thông báo đã được gửi tới " + request.getEmail(),
                        response));
    }

    // ════════════════════════════════════════════════════
    //  LOGIN / LOGOUT / REFRESH
    // ════════════════════════════════════════════════════

    /**
     * POST /api/auth/login
     * Body: { email, password }
     * Response: { accessToken, refreshToken, user }
     */
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(
                ApiResponse.success("Đăng nhập thành công", authService.login(request)));
    }

    /**
     * POST /api/auth/logout
     * Body: { refreshToken }
     * Xóa refresh token → đăng xuất
     */
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @RequestHeader("Refresh-Token") String refreshToken) {

        authService.logout(refreshToken);

        return ResponseEntity.ok(ApiResponse.success("Đăng xuất thành công"));
    }

    /**
     * POST /api/auth/refresh-token
     * Body: { refreshToken }
     * Lấy access token mới (khi access token hết hạn)
     */
    @PostMapping("/refresh-token")
    public ResponseEntity<ApiResponse<AuthResponse>> refreshToken(@Valid @RequestBody RefreshTokenRequest request) {
        return ResponseEntity.ok(
                ApiResponse.success("Cấp token mới thành công", authService.refreshToken(request.getRefreshToken())));
    }

    // ════════════════════════════════════════════════════
    //  ACCOUNT MANAGEMENT (cần đăng nhập)
    // ════════════════════════════════════════════════════

    /**
     * GET /api/auth/me
     * Lấy thông tin tài khoản đang đăng nhập
     */
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> me(
            @AuthenticationPrincipal UserDetails userDetails) {
        UserResponse response = authService.getCurrentUserProfile(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Thông tin tài khoản", response));
    }

    /**
     * PUT /api/auth/change-password
     * Body: { currentPassword, newPassword, confirmPassword }
     */
    @PutMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody ChangePasswordRequest request) {

        authService.changePassword(userDetails.getUsername(), request);
        return ResponseEntity.ok(
                ApiResponse.success("Đổi mật khẩu thành công. Vui lòng đăng nhập lại trên các thiết bị khác."));
    }

    /**
     * PUT /api/auth/update-account
     * Body: { fullName, phone, address } — field nào null thì giữ nguyên
     */
    @PutMapping(value = "/update-account", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<UserResponse>> updateAccount(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) String fullName,
            @RequestParam(required = false) String phone,
            @RequestParam(required = false) String address,
            @RequestParam(required = false) MultipartFile avatarFile
    ) {
        UserResponse response = authService.updateAccountWithFile(
                userDetails.getUsername(),
                fullName,
                phone,
                address,
                avatarFile
        );

        return ResponseEntity.ok(ApiResponse.success("Cập nhật thông tin thành công", response));
    }

    // ════════════════════════════════════════════════════
    //  FORGOT / RESET PASSWORD (public)
    // ════════════════════════════════════════════════════

    /**
     * POST /api/auth/forgot-password
     * Body: { email }
     * Gửi link reset về email (hết hạn sau 30 phút)
     */
    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {

        authService.forgotPassword(request);
        return ResponseEntity.ok(ApiResponse.success(
                "Nếu email tồn tại trong hệ thống, link đặt lại mật khẩu đã được gửi."));
    }

    /**
     * POST /api/auth/reset-password
     * Body: { token, newPassword, confirmPassword }
     */
    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {

        authService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.success("Đặt lại mật khẩu thành công. Vui lòng đăng nhập."));
    }
}
