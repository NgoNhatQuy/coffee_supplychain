package org.example.toancoffeeshop.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.toancoffeeshop.dto.request.*;
import org.example.toancoffeeshop.dto.response.AuthResponse;
import org.example.toancoffeeshop.dto.response.LoyaltyResponse;
import org.example.toancoffeeshop.dto.response.UserResponse;
import org.example.toancoffeeshop.entity.Customer;
import org.example.toancoffeeshop.entity.LoyaltyAccount;
import org.example.toancoffeeshop.entity.RefreshToken;
import org.example.toancoffeeshop.entity.Role;
import org.example.toancoffeeshop.entity.User;
import org.example.toancoffeeshop.enums.LoyaltyTier;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.exception.UnauthorizedException;
import org.example.toancoffeeshop.repository.CustomerRepository;
import org.example.toancoffeeshop.repository.LoyaltyAccountRepository;
import org.example.toancoffeeshop.repository.RefreshTokenRepository;
import org.example.toancoffeeshop.repository.RoleRepository;
import org.example.toancoffeeshop.repository.UserRepository;
import org.example.toancoffeeshop.service.AuthService;
import org.example.toancoffeeshop.util.JwtUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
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
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.time.LocalDateTime;
import java.nio.charset.StandardCharsets;
import java.net.URLEncoder;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthServiceImpl implements AuthService {

    private final UserRepository        userRepository;
    private final CustomerRepository    customerRepository;
    private final RoleRepository        roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder       passwordEncoder;
    private final AuthenticationManager authManager;
    private final UserDetailsService    userDetailsService;
    private final JwtUtil               jwtUtil;
    private final JavaMailSender        mailSender;
    private final LoyaltyAccountRepository loyaltyAccountRepository;

    @Value("${app.jwt.refresh-token-expiration}")
    private long refreshTokenExpiration;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    private static final long REGISTER_VERIFY_SECONDS = 2 * 60;
    private static final long REGISTER_VERIFIED_HOLD_SECONDS = 15 * 60;

    private final Map<String, PendingRegistrationVerification> pendingRegisterByEmail = new ConcurrentHashMap<>();
    private final Map<String, PendingRegistrationVerification> pendingRegisterByToken = new ConcurrentHashMap<>();

    private static class PendingRegistrationVerification {
        private final String email;
        private final String token;
        private Instant expiresAt;
        private boolean verified;

        private PendingRegistrationVerification(String email, String token, Instant expiresAt) {
            this.email = email;
            this.token = token;
            this.expiresAt = expiresAt;
            this.verified = false;
        }
    }

    // ════════════════════════════════════════════════════════════════
    //  ĐĂNG KÝ TÀI KHOẢN
    // ════════════════════════════════════════════════════════════════
    @Override
    public void requestRegistrationVerification(String email) {
        String normalizedEmail = normalizeEmail(email);
        cleanupExpiredRegistrationVerifications();

        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new BadRequestException("Email đã tồn tại");
        }

        PendingRegistrationVerification oldPending = pendingRegisterByEmail.remove(normalizedEmail);
        if (oldPending != null) {
            pendingRegisterByToken.remove(oldPending.token);
        }

        String token = UUID.randomUUID().toString();
        PendingRegistrationVerification pending = new PendingRegistrationVerification(
                normalizedEmail,
                token,
                Instant.now().plusSeconds(REGISTER_VERIFY_SECONDS));

        pendingRegisterByEmail.put(normalizedEmail, pending);
        pendingRegisterByToken.put(token, pending);

        try {
            sendRegisterVerificationEmail(normalizedEmail, token);
        } catch (MailException ex) {
            pendingRegisterByEmail.remove(normalizedEmail);
            pendingRegisterByToken.remove(token);
            log.error("[REGISTER VERIFY] Gửi email thất bại tới {}: {}", normalizedEmail, ex.getMessage());
            throw new BadRequestException("Không thể gửi email xác thực. Vui lòng thử lại sau.");
        }
    }

    @Override
    public boolean isRegistrationEmailVerified(String email) {
        String normalizedEmail = normalizeEmail(email);
        cleanupExpiredRegistrationVerifications();

        PendingRegistrationVerification pending = pendingRegisterByEmail.get(normalizedEmail);
        return pending != null && pending.verified;
    }

    @Override
    @Transactional
    public UserResponse register(RegisterRequest request) {

        String normalizedEmail = normalizeEmail(request.getEmail());
        cleanupExpiredRegistrationVerifications();

        PendingRegistrationVerification pending = pendingRegisterByEmail.get(normalizedEmail);
        if (pending == null || !pending.verified || pending.expiresAt.isBefore(Instant.now())) {
            throw new BadRequestException("Vui lòng xác thực email trước khi tạo tài khoản");
        }

        // 1. Confirm password
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Xác nhận mật khẩu không khớp");
        }

        // 2. Validate password
        if (!isValidPassword(request.getPassword())) {
            throw new BadRequestException(
                    "Mật khẩu phải từ 8-50 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt");
        }

        // 3. Email đã có user chưa
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new BadRequestException(
                    "Email đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng chức năng quên mật khẩu.");
        }

        // 4. Role USER
        Role roleUser = roleRepository.findByName("ROLE_USER")
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy ROLE_USER"));

        // 5. Create User
        User user = User.builder()
                .email(normalizedEmail)
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName().trim())
                .roles(Set.of(roleUser))
                .isActive(true)
                .isVerified(true)
                .build();

        User savedUser = userRepository.save(user);

        // =================================================
        // CUSTOMER
        // =================================================

        Customer customer = customerRepository
                .findByEmailIgnoreCase(normalizedEmail)
                .orElse(null);

        Customer savedCustomer;

        if (customer == null) {

            // Khách hoàn toàn mới
            customer = Customer.builder()
                    .user(savedUser)
                    .email(savedUser.getEmail())
                    .fullName(savedUser.getFullName())
                    .phone(request.getPhone())
                    .address(request.getAddress())
                    .isActive(true)
                    .build();

        } else {

            // Khách đã tồn tại (ví dụ POS tạo trước)

            if (customer.getUser() != null) {
                throw new BadRequestException(
                        "Email đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng chức năng quên mật khẩu.");
            }

            // Link account
            customer.setUser(savedUser);

            // Update thông tin nếu khác
            if (request.getFullName() != null &&
                    !request.getFullName().equals(customer.getFullName())) {

                log.info("Update customer name: {} -> {}",
                        customer.getFullName(),
                        request.getFullName());

                customer.setFullName(request.getFullName().trim());
            }

            if (request.getPhone() != null &&
                    !request.getPhone().equals(customer.getPhone())) {

                log.info("Update customer phone: {} -> {}",
                        customer.getPhone(),
                        request.getPhone());

                customer.setPhone(request.getPhone());
            }

            if (request.getAddress() != null &&
                    !request.getAddress().equals(customer.getAddress())) {

                log.info("Update customer address: {} -> {}",
                        customer.getAddress(),
                        request.getAddress());

                customer.setAddress(request.getAddress());
            }

            customer.setIsActive(true);
        }

        savedCustomer = customerRepository.save(customer);

        // =================================================
        // LOYALTY ACCOUNT
        // =================================================

        LoyaltyAccount loyalty = loyaltyAccountRepository
                .findByCustomerId(savedCustomer.getId())
                .orElse(null);

        if (loyalty == null) {

            loyalty = LoyaltyAccount.builder()
                    .customer(savedCustomer)
                    .points(0)
                    .totalSpent(BigDecimal.ZERO)
                    .tier(LoyaltyTier.BRONZE)
                    .build();

            loyalty = loyaltyAccountRepository.save(loyalty);
        }

        // =================================================
        // REMOVE VERIFY TOKEN
        // =================================================

        pendingRegisterByEmail.remove(normalizedEmail);
        pendingRegisterByToken.remove(pending.token);

        log.info("[REGISTER SUCCESS] {}", savedUser.getEmail());

        return toUserResponse(savedUser, savedCustomer);
    }

    // ════════════════════════════════════════════════════════════════
    //  QUẢN TRỊ VIÊN TẠO NGƯỜI DÙNG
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
                    .orElseThrow(() -> new BadRequestException("Quyền (Role) không tồn tại: " + name));
            roles.add(role);
        }

        // 3. Tạo user
        User user = User.builder()
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .roles(roles)
                .isActive(true)
                .isVerified(true)
                .emailVerificationToken(null)
                .build();

        User savedUser = userRepository.save(user);

        // =================================================
        // CUSTOMER
        // =================================================

        Customer customer = customerRepository
                .findByEmailIgnoreCase(savedUser.getEmail())
                .orElse(null);

        Customer savedCustomer;

        if (customer == null) {

            // chưa có customer → tạo mới
            customer = Customer.builder()
                    .user(savedUser)
                    .email(savedUser.getEmail())
                    .fullName(savedUser.getFullName())
                    .phone(request.getPhone())
                    .address(request.getAddress())
                    .isActive(true)
                    .build();

        } else {

            // đã có customer
            if (customer.getUser() != null) {
                throw new BadRequestException("Email này đã có tài khoản đăng nhập");
            }

            // link user
            customer.setUser(savedUser);

            // cập nhật nếu khác
            if (request.getFullName() != null &&
                    !request.getFullName().equals(customer.getFullName())) {

                log.warn("Tên khác với customer cũ: {} -> {}",
                        customer.getFullName(),
                        request.getFullName());

                customer.setFullName(request.getFullName());
            }

            if (request.getPhone() != null &&
                    !request.getPhone().equals(customer.getPhone())) {

                log.warn("Phone khác với customer cũ: {} -> {}",
                        customer.getPhone(),
                        request.getPhone());

                customer.setPhone(request.getPhone());
            }

            if (request.getAddress() != null &&
                    !request.getAddress().equals(customer.getAddress())) {

                customer.setAddress(request.getAddress());
            }
        }

        savedCustomer = customerRepository.save(customer);

        // =================================================
        // LOYALTY ACCOUNT
        // =================================================

        LoyaltyAccount loyalty = loyaltyAccountRepository
                .findByCustomerId(savedCustomer.getId())
                .orElse(null);

        if (loyalty == null) {

            loyalty = LoyaltyAccount.builder()
                    .customer(savedCustomer)
                    .points(0)
                    .totalSpent(BigDecimal.ZERO)
                    .tier(LoyaltyTier.BRONZE)
                    .build();

            loyaltyAccountRepository.save(loyalty);
        }

    // =================================================
    // EMAIL
    // =================================================

        sendAccountCreatedEmail(savedUser.getEmail(), request.getPassword());

        log.info("[QUẢN TRỊ VIÊN TẠO NGƯỜI DÙNG] Email: {} — Quyền: {}",
                savedUser.getEmail(),
                request.getRoleNames());

        return toUserResponse(savedUser, savedCustomer);
    }

    // ════════════════════════════════════════════════════════════════
    //  XÁC THỰC EMAIL
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void verifyEmail(String token) {
        Optional<User> userOptional = userRepository.findByEmailVerificationToken(token);
        if (userOptional.isPresent()) {
            User user = userOptional.get();
            user.setIsVerified(true);
            user.setEmailVerificationToken(null);
            userRepository.save(user);
            log.info("[XÁC THỰC EMAIL] Xác thực tài khoản thành công: {}", user.getEmail());
            return;
        }

        cleanupExpiredRegistrationVerifications();
        PendingRegistrationVerification pending = pendingRegisterByToken.get(token);
        if (pending == null) {
            throw new BadRequestException("Mã xác thực không hợp lệ hoặc đã hết hạn");
        }

        pending.verified = true;
        pending.expiresAt = Instant.now().plusSeconds(REGISTER_VERIFIED_HOLD_SECONDS);
        log.info("[XÁC THỰC EMAIL] Xác thực email đăng ký thành công: {}", pending.email);
    }

    // ════════════════════════════════════════════════════════════════
    //  GỬI LẠI EMAIL XÁC THỰC
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void resendVerificationEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", email));

        if (user.getIsVerified()) {
            throw new BadRequestException("Tài khoản đã được xác thực rồi");
        }

        String newToken = UUID.randomUUID().toString();
        user.setEmailVerificationToken(newToken);
        userRepository.save(user);

        sendVerificationEmail(email, newToken);
        log.info("[GỬI LẠI XÁC THỰC] Gửi lại email xác thực: {}", email);
    }

    // ════════════════════════════════════════════════════════════════
    //  ĐĂNG NHẬP
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public AuthResponse login(LoginRequest request) {

        // 1. Kiểm tra user tồn tại
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadRequestException("Email hoặc mật khẩu không đúng"));

        // 2. Kiểm tra tài khoản bị khóa
        if (!user.getIsActive()) {
            throw new LockedException("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.");
        }

        // 3. Kiểm tra đã verify email chưa
        if (!user.getIsVerified()) {
            throw new BadRequestException(
                    "Tài khoản chưa xác thực email. Vui lòng kiểm tra hộp thư hoặc yêu cầu gửi lại.");
        }

        // 4. Xác thực mật khẩu
        authManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));

        // 5. Tạo tokens
        UserDetails userDetails = userDetailsService.loadUserByUsername(request.getEmail());
        String accessToken  = jwtUtil.generateAccessToken(userDetails);
        String refreshToken = generateRefreshToken(user);

        // 6. Lấy thông tin Customer (nếu có) để trả về cùng lúc
        Customer customer = customerRepository.findByUserId(user.getId()).orElse(null);

        log.info("[ĐĂNG NHẬP] Đăng nhập thành công: {}", request.getEmail());

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .user(toUserResponse(user, customer))
                .build();
    }

    // ════════════════════════════════════════════════════════════════
    //  ĐĂNG XUẤT
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void logout(String refreshToken) {
        refreshTokenRepository.findByToken(refreshToken)
                .ifPresent(refreshTokenRepository::delete);
        log.info("[ĐĂNG XUẤT] Xóa refresh token thành công");
    }

    // ════════════════════════════════════════════════════════════════
    //  CẤP LẠI TOKEN (REFRESH TOKEN)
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

        Customer customer = customerRepository.findByUserId(user.getId()).orElse(null);

        return AuthResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .user(toUserResponse(user, customer))
                .build();
    }

    @Override
    @Transactional(readOnly = true)
        public UserResponse getCurrentUserProfile(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        Customer customer = customerRepository.findByUserId(user.getId()).orElse(null);
        return toUserResponse(user, customer);
    }

    // ════════════════════════════════════════════════════════════════
    //  ĐỔI MẬT KHẨU
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Mật khẩu xác nhận không khớp");
        }

        if (request.getNewPassword().equals(request.getCurrentPassword())) {
            throw new BadRequestException("Mật khẩu mới phải khác mật khẩu hiện tại");
        }

        if (!isValidPassword(request.getNewPassword())) {
            throw new BadRequestException(
                    "Mật khẩu phải từ 8-50 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", email));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Mật khẩu hiện tại không đúng");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        refreshTokenRepository.deleteByUser(user);
        log.info("[ĐỔI MẬT KHẨU THÀNH CÔNG] {}", email);
    }

    // ════════════════════════════════════════════════════════════════
    //  CẬP NHẬT TÀI KHOẢN
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public UserResponse updateAccountWithFile(String email,
                                              String fullName,
                                              String phone,
                                              String address,
                                              MultipartFile avatarFile) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));

        Customer customer = customerRepository.findByUserId(user.getId()).orElse(null);

        // ===== UPDATE USER =====
        if (fullName != null && !fullName.trim().isEmpty()) {
            user.setFullName(fullName);
            if (customer != null) {
                customer.setFullName(fullName);
            }
        }

        // ===== UPDATE CUSTOMER =====
        if (customer != null) {
            if (phone != null && !phone.trim().isEmpty()) {
                customer.setPhone(phone);
            }

            if (address != null && !address.trim().isEmpty()) {
                customer.setAddress(address);
            }
        }

        // ===== UPLOAD AVATAR =====
        if (avatarFile != null && !avatarFile.isEmpty()) {

            String contentType = avatarFile.getContentType();

            // chỉ cho phép ảnh
            if (contentType == null || !contentType.startsWith("image/")) {
                throw new BadRequestException("Chỉ được upload file ảnh");
            }

            // giới hạn 5MB
            if (avatarFile.getSize() > 5 * 1024 * 1024) {
                throw new BadRequestException("Ảnh tối đa 5MB");
            }

            try {
                String originalFilename = avatarFile.getOriginalFilename();
                String safeOriginalFilename = (originalFilename == null || originalFilename.isBlank())
                        ? "avatar.jpg"
                        : Paths.get(originalFilename)
                                .getFileName()
                                .toString()
                                .replaceAll("[^a-zA-Z0-9._-]", "_");

                String fileName = System.currentTimeMillis() + "_" + UUID.randomUUID() + "_" + safeOriginalFilename;

                Path uploadPath = Paths.get("uploads").toAbsolutePath().normalize();
                Files.createDirectories(uploadPath);

                Path filePath = uploadPath.resolve(fileName).normalize();
                Files.copy(avatarFile.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

                user.setAvatarUrl("/uploads/" + fileName);

            } catch (Exception e) {
                log.error("Upload avatar failed for user {}: {}", email, e.getMessage(), e);
                throw new BadRequestException("Không thể lưu ảnh đại diện. Vui lòng thử lại.");
            }
        }

        // Save
        if (customer != null) {
            customerRepository.save(customer);
        }

        user.setUpdatedAt(LocalDateTime.now());
        User savedUser = userRepository.save(user);

        return toUserResponse(savedUser, customer);
    }

    // ════════════════════════════════════════════════════════════════
    //  QUÊN MẬT KHẨU & ĐẶT LẠI MẬT KHẨU
    // ════════════════════════════════════════════════════════════════
    @Override
    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng", "email", request.getEmail()));

        String token = UUID.randomUUID().toString();
        user.setResetPasswordToken(token);
        user.setResetPasswordExpiry(LocalDateTime.now().plusMinutes(30));
        userRepository.save(user);

        sendResetPasswordEmail(user.getEmail(), token);
        log.info("[QUÊN MẬT KHẨU] Gửi email đặt lại: {}", request.getEmail());
    }

    @Override
    @Transactional
    public void resetPassword(ResetPasswordRequest request) {

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Mật khẩu mới và xác nhận không khớp");
        }

        if (!isValidPassword(request.getNewPassword())) {
            throw new BadRequestException(
                    "Mật khẩu phải từ 8-50 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt");
        }

        User user = userRepository.findByResetPasswordToken(request.getToken())
                .orElseThrow(() -> new BadRequestException("Link đặt lại mật khẩu không hợp lệ"));

        if (user.getResetPasswordExpiry() == null) {
            throw new BadRequestException("Link đặt lại mật khẩu đã được sử dụng");
        }

        if (user.getResetPasswordExpiry().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Link đặt lại mật khẩu đã hết hạn. Vui lòng yêu cầu lại.");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setResetPasswordToken(null);
        user.setResetPasswordExpiry(null);

        userRepository.save(user);
        refreshTokenRepository.deleteByUser(user);

        log.info("[RESET PASSWORD] Đặt lại mật khẩu thành công: {}", user.getEmail());
    }

    // ════════════════════════════════════════════════════════════════
    //  CÁC HÀM HỖ TRỢ BÊN TRONG (PRIVATE HELPERS)
    // ════════════════════════════════════════════════════════════════

    private String generateRefreshToken(User user) {
        Optional<RefreshToken> existingToken = refreshTokenRepository.findByUser(user);
        RefreshToken refreshToken;

        if (existingToken.isPresent()) {
            refreshToken = existingToken.get();
        } else {
            refreshToken = new RefreshToken();
            refreshToken.setUser(user);
        }

        refreshToken.setToken(UUID.randomUUID().toString());
        refreshToken.setExpiryDate(Instant.now().plusSeconds(7 * 24 * 60 * 60)); // 7 ngày
        refreshTokenRepository.save(refreshToken);

        return refreshToken.getToken();
    }

    public UserResponse toUserResponse(User user, Customer customer) {
        return UserResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .avatarUrl(user.getAvatarUrl())
                .phone(customer != null ? customer.getPhone() : null)
                .address(customer != null ? customer.getAddress() : null)
                .isActive(user.getIsActive())
                .isVerified(user.getIsVerified())
                .roles(user.getRoles() == null ? Set.of() :
                        user.getRoles().stream()
                                .map(Role::getName)
                                .collect(Collectors.toSet()))
                // Permission
                .permissions(user.getRoles() == null ? Set.of() :
                        user.getRoles().stream()
                                .flatMap(role -> role.getPermissions().stream())
                                .map(permission -> permission.getName())
                                .collect(Collectors.toSet()))
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }

    public UserResponse toUserResponse(User user) {
        Customer customer = null;
        if (user.getId() != null) {
            customer = customerRepository.findByUserId(user.getId()).orElse(null);
        }
        return toUserResponse(user, customer);
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private void cleanupExpiredRegistrationVerifications() {
        Instant now = Instant.now();
        pendingRegisterByEmail.entrySet().removeIf(entry -> entry.getValue().expiresAt.isBefore(now));
        pendingRegisterByToken.entrySet().removeIf(entry -> entry.getValue().expiresAt.isBefore(now));
    }

    private void sendRegisterVerificationEmail(String email, String token) {
        String encodedEmail = URLEncoder.encode(email, StandardCharsets.UTF_8);
        String link = frontendUrl + "/verify-email?token=" + token + "&email=" + encodedEmail + "&flow=register";

        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setTo(email);
        msg.setSubject("[CoffeeFC] Xác thực email đăng ký");
        msg.setText(
                "Xin chào,\n\n" +
                        "Bạn vừa yêu cầu xác thực email để đăng ký tài khoản.\n\n" +
                        "Nhấn vào link dưới đây trong 2 phút:\n" +
                        link + "\n\n" +
                        "Nếu bạn không thực hiện thao tác này, hãy bỏ qua email này.\n\n" +
                        "CoffeeFC Team"
        );
        mailSender.send(msg);
    }

    private void sendVerificationEmail(String email, String token) {
        String encodedEmail = URLEncoder.encode(email, StandardCharsets.UTF_8);
        String link = frontendUrl + "/verify-email?token=" + token + "&email=" + encodedEmail;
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

    private boolean isValidPassword(String password) {

        String regex =
                "^(?=.*[a-z])" +     // phải có chữ thường
                        "(?=.*[A-Z])" +      // phải có chữ hoa
                        "(?=.*\\d)" +        // phải có số
                        "(?=.*[@$!%*?&])" +  // phải có ký tự đặc biệt
                        ".{8,50}$";            // tối thiểu 8 ký tự

        return password.matches(regex);
    }
}