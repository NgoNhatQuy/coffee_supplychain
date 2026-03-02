package org.example.toancoffeeshop.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.toancoffeeshop.dto.request.*;
import org.example.toancoffeeshop.dto.response.AuthResponse;
import org.example.toancoffeeshop.dto.response.UserResponse;
import org.example.toancoffeeshop.entity.RefreshToken;
import org.example.toancoffeeshop.entity.Role;
import org.example.toancoffeeshop.entity.User;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.exception.UnauthorizedException;
import org.example.toancoffeeshop.repository.RefreshTokenRepository;
import org.example.toancoffeeshop.repository.RoleRepository;
import org.example.toancoffeeshop.repository.UserRepository;
import org.example.toancoffeeshop.service.AuthService;
import org.example.toancoffeeshop.util.JwtUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthServiceImpl implements AuthService {

    private final UserRepository        userRepository;
    private final RoleRepository        roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder       passwordEncoder;
    private final AuthenticationManager authManager;
    private final UserDetailsService    userDetailsService;
    private final JwtUtil               jwtUtil;
    private final JavaMailSender        mailSender;

    @Value("${app.jwt.refresh-token-expiration}")
    private long refreshTokenExpiration;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Override
    @Transactional
    public UserResponse register(RegisterRequest request) {

        // 1. Kiểm tra email đã tồn tại chưa
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email đã được sử dụng: " + request.getEmail());
        }

        // 2. Lấy role mặc định ROLE_STAFF (tạo nếu chưa có)
        Role defaultRole = roleRepository.findByName("ROLE_USER")
                .orElseGet(() -> roleRepository.save(
                        Role.builder()
                                .name("ROLE_USER")
                                .description("Người dùng")
                                .build()));

        // 3. Tạo token xác thực email
        String verifyToken = UUID.randomUUID().toString();

        // 4. Tạo user
        User user = User.builder()
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .phone(request.getPhone())
                .roles(Set.of(defaultRole))
                .isActive(true)
                .isVerified(false)
                .emailVerificationToken(verifyToken)
                .build();

        User saved = userRepository.save(user);

        // 5. Gửi email xác thực
        sendVerificationEmail(saved.getEmail(), verifyToken);

        log.info("[REGISTER] Email: {} — chờ xác thực email", request.getEmail());
        return toUserResponse(saved);
    }

    // ════════════════════════════════════════════════════════════════
    //  ADMIN CREATE USER — Admin tạo (isVerified=true, gán role luôn)
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public UserResponse adminCreateUser(AdminCreateUserRequest request) {

        // 1. Kiểm tra email đã tồn tại chưa
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email đã được sử dụng: " + request.getEmail());
        }

        // 2. Lấy các roles theo tên
        Set<Role> roles = new HashSet<>();
        for (String roleName : request.getRoleNames()) {
            String name = roleName.toUpperCase().startsWith("ROLE_")
                    ? roleName.toUpperCase()
                    : "ROLE_" + roleName.toUpperCase();

            Role role = roleRepository.findByName(name)
                    .orElseThrow(() -> new BadRequestException("Role không tồn tại: " + name));
            roles.add(role);
        }

        // 3. Tạo user — isVerified=true, không cần verify email
        User user = User.builder()
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .phone(request.getPhone())
                .address(request.getAddress())
                .roles(roles)
                .isActive(true)
                .isVerified(true)               // Admin tạo → verified ngay
                .emailVerificationToken(null)   // không cần token
                .build();

        User saved = userRepository.save(user);

        // 4. Gửi email thông báo tài khoản đã được tạo
        sendAccountCreatedEmail(saved.getEmail(), request.getPassword());

        log.info("[ADMIN CREATE USER] Email: {} — Roles: {}", saved.getEmail(), request.getRoleNames());
        return toUserResponse(saved);
    }

    // ════════════════════════════════════════════════════════════════
    //  VERIFY EMAIL
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void verifyEmail(String token) {
        User user = userRepository.findByEmailVerificationToken(token)
                .orElseThrow(() -> new BadRequestException(
                        "Token xác thực không hợp lệ hoặc đã được sử dụng"));

        user.setIsVerified(true);
        user.setEmailVerificationToken(null); // xóa token sau khi dùng
        userRepository.save(user);

        log.info("[VERIFY EMAIL] Xác thực thành công: {}", user.getEmail());
    }

    // ════════════════════════════════════════════════════════════════
    //  RESEND VERIFICATION EMAIL
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void resendVerificationEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        if (user.getIsVerified()) {
            throw new BadRequestException("Tài khoản đã được xác thực rồi");
        }

        String newToken = UUID.randomUUID().toString();
        user.setEmailVerificationToken(newToken);
        userRepository.save(user);

        sendVerificationEmail(email, newToken);
        log.info("[RESEND VERIFY] Gửi lại email xác thực: {}", email);
    }

    // ════════════════════════════════════════════════════════════════
    //  LOGIN
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public AuthResponse login(LoginRequest request) {

        // 1. Kiểm tra user tồn tại
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadRequestException("Email hoặc mật khẩu không đúng"));

        // 2. Kiểm tra tài khoản bị khóa
        if (!user.getIsActive()) {
            throw new LockedException("Tài khoản đã bị khóa. Vui lòng liên hệ admin.");
        }

        // 3. Kiểm tra đã verify email chưa
        if (!user.getIsVerified()) {
            throw new BadRequestException(
                    "Tài khoản chưa xác thực email. Vui lòng kiểm tra hộp thư hoặc yêu cầu gửi lại.");
        }

        // 4. Xác thực password
        authManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));

        // 5. Tạo tokens
        UserDetails userDetails = userDetailsService.loadUserByUsername(request.getEmail());
        String accessToken  = jwtUtil.generateAccessToken(userDetails);
        String refreshToken = generateRefreshToken(user);

        log.info("[LOGIN] Đăng nhập thành công: {}", request.getEmail());
        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .user(toUserResponse(user))
                .build();
    }

    // ════════════════════════════════════════════════════════════════
    //  LOGOUT
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void logout(String refreshToken) {
        refreshTokenRepository.findByToken(refreshToken)
                .ifPresent(refreshTokenRepository::delete);
        log.info("[LOGOUT] Xóa refresh token thành công");
    }

    // ════════════════════════════════════════════════════════════════
    //  REFRESH TOKEN
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public AuthResponse refreshToken(String refreshToken) {

        RefreshToken stored = refreshTokenRepository.findByToken(refreshToken)
                .orElseThrow(() -> new UnauthorizedException("Refresh token không tồn tại"));

        if (stored.getExpiryDate().isBefore(Instant.now())) {
            refreshTokenRepository.delete(stored);
            throw new UnauthorizedException("Refresh token đã hết hạn. Vui lòng đăng nhập lại.");
        }

        User user = stored.getUser();
        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());

        String newAccessToken  = jwtUtil.generateAccessToken(userDetails);
        String newRefreshToken = generateRefreshToken(user);

        return AuthResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .user(toUserResponse(user))
                .build();
    }

    // ════════════════════════════════════════════════════════════════
    //  CHANGE PASSWORD
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Mật khẩu mới và xác nhận mật khẩu không khớp");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Mật khẩu hiện tại không đúng");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        // Xóa tất cả refresh token → buộc đăng nhập lại
        refreshTokenRepository.deleteByUser(user);
        log.info("[CHANGE PASSWORD] Đổi mật khẩu thành công: {}", email);
    }

    // ════════════════════════════════════════════════════════════════
    //  UPDATE ACCOUNT
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public UserResponse updateAccount(String email, UpdateAccountRequest request) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        // Chỉ update field nào được gửi lên (null = giữ nguyên)
        if (request.getFullName() != null) user.setFullName(request.getFullName());
        if (request.getPhone()    != null) user.setPhone(request.getPhone());
        if (request.getAddress()  != null) user.setAddress(request.getAddress());

        return toUserResponse(userRepository.save(user));
    }

    // ════════════════════════════════════════════════════════════════
    //  FORGOT PASSWORD
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", request.getEmail()));

        String token = UUID.randomUUID().toString();
        user.setResetPasswordToken(token);
        user.setResetPasswordExpiry(LocalDateTime.now().plusMinutes(30));
        userRepository.save(user);

        sendResetPasswordEmail(user.getEmail(), token);
        log.info("[FORGOT PASSWORD] Gửi email reset: {}", request.getEmail());
    }

    // ════════════════════════════════════════════════════════════════
    //  RESET PASSWORD
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void resetPassword(ResetPasswordRequest request) {

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Mật khẩu mới và xác nhận không khớp");
        }

        User user = userRepository.findByResetPasswordToken(request.getToken())
                .orElseThrow(() -> new BadRequestException("Token không hợp lệ hoặc đã hết hạn"));

        if (user.getResetPasswordExpiry().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Token đã hết hạn (30 phút). Vui lòng yêu cầu lại.");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setResetPasswordToken(null);
        user.setResetPasswordExpiry(null);
        userRepository.save(user);

        log.info("[RESET PASSWORD] Reset thành công: {}", user.getEmail());
    }

    // ════════════════════════════════════════════════════════════════
    //  PRIVATE HELPERS
    // ════════════════════════════════════════════════════════════════

    private String generateRefreshToken(User user) {

        Optional<RefreshToken> existingToken =
                refreshTokenRepository.findByUser(user);

        RefreshToken refreshToken;

        if (existingToken.isPresent()) {
            refreshToken = existingToken.get();
        } else {
            refreshToken = new RefreshToken();
            refreshToken.setUser(user);
        }

        refreshToken.setToken(UUID.randomUUID().toString());
        refreshToken.setExpiryDate(
                Instant.now().plusSeconds(7 * 24 * 60 * 60)
        );

        refreshTokenRepository.save(refreshToken);

        return refreshToken.getToken();
    }

    // Email xác thực tài khoản (tự đăng ký)
    private void sendVerificationEmail(String email, String token) {
        String link = frontendUrl + "/verify-email?token=" + token;
        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setTo(email);
        msg.setSubject("[CoffeeFC] Xác thực tài khoản của bạn");
        msg.setText(
                "Xin chào,\n\n" +
                "Cảm ơn bạn đã đăng ký tài khoản CoffeeFC!\n\n" +
                "Nhấn vào link dưới đây để xác thực email:\n" +
                link + "\n\n" +
                "(Link không có thời hạn, chỉ dùng được 1 lần)\n\n" +
                "Nếu bạn không đăng ký, hãy bỏ qua email này.\n\n" +
                "CoffeeFC Team"
        );
        mailSender.send(msg);
    }

    // Email thông báo tài khoản được tạo bởi admin
    private void sendAccountCreatedEmail(String email, String rawPassword) {
        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setTo(email);
        msg.setSubject("[CoffeeFC] Tài khoản của bạn đã được tạo");
        msg.setText(
                "Xin chào,\n\n" +
                "Tài khoản CoffeeFC của bạn đã được tạo bởi quản trị viên.\n\n" +
                "Thông tin đăng nhập:\n" +
                "  Email   : " + email + "\n" +
                "  Mật khẩu: " + rawPassword + "\n\n" +
                "Vui lòng đổi mật khẩu sau khi đăng nhập lần đầu.\n" +
                "Đăng nhập tại: " + frontendUrl + "/login\n\n" +
                "CoffeeFC Team"
        );
        mailSender.send(msg);
    }

    // Email reset mật khẩu
    private void sendResetPasswordEmail(String email, String token) {
        String link = frontendUrl + "/reset-password?token=" + token;
        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setTo(email);
        msg.setSubject("[CoffeeFC] Đặt lại mật khẩu");
        msg.setText(
                "Bạn vừa yêu cầu đặt lại mật khẩu.\n\n" +
                "Nhấn vào link dưới đây (có hiệu lực 30 phút):\n" +
                link + "\n\n" +
                "Nếu bạn không yêu cầu, hãy bỏ qua email này.\n\n" +
                "CoffeeFC Team"
        );
        mailSender.send(msg);
    }

    // Convert User entity → UserResponse DTO
    public UserResponse toUserResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phone(user.getPhone())
                .address(user.getAddress())
                .isActive(user.getIsActive())
                .isVerified(user.getIsVerified())
                .roles(user.getRoles() == null ? Set.of() :
                        user.getRoles().stream()
                                .map(Role::getName)
                                .collect(Collectors.toSet()))
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}
