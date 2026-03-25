package org.example.toancoffeeshop.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.toancoffeeshop.dto.request.*;
import org.example.toancoffeeshop.dto.response.CustomerResponse;
import org.example.toancoffeeshop.dto.response.LoyaltyResponse;
import org.example.toancoffeeshop.dto.response.OrderResponse;
import org.example.toancoffeeshop.dto.response.SegmentResponse;
import org.example.toancoffeeshop.entity.Customer;
import org.example.toancoffeeshop.entity.CustomerOrder;
import org.example.toancoffeeshop.entity.LoyaltyAccount;
import org.example.toancoffeeshop.entity.Segment;
import org.example.toancoffeeshop.enums.LoyaltyTier;
import org.example.toancoffeeshop.enums.OrderStatus;
import org.example.toancoffeeshop.enums.SegmentType;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.repository.*;
import org.example.toancoffeeshop.service.CustomerService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CustomerServiceImpl implements CustomerService {

    private final CustomerRepository customerRepository;
    private final LoyaltyAccountRepository loyaltyAccountRepository;
    private final CustomerOrderRepository orderRepository;
    private final SegmentRepository segmentRepository;
    private final UserRepository userRepository;

    // ========================================================================
    // 1. CUSTOMER MANAGEMENT
    // ========================================================================

    /**
     * Tạo khách hàng mới cùng tài khoản thẻ thành viên mặc định (BRONZE).
     */
    @Override
    @Transactional
    public CustomerResponse createCustomer(CreateCustomerRequest request) {

        // Validate email/phone không trùng
        if (request.getEmail() != null && customerRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email đã được sử dụng: " + request.getEmail());
        }
        if (request.getPhone() != null && customerRepository.existsByPhone(request.getPhone())) {
            throw new BadRequestException("Số điện thoại đã được sử dụng: " + request.getPhone());
        }

        // Tạo customer
        Customer customer = Customer.builder()
                .fullName(request.getFullName())
                .email(request.getEmail() != null ? request.getEmail().trim() : null)
                .phone(request.getPhone())
                .address(request.getAddress())
//                .dateOfBirth(request.getDateOfBirth())
//                .gender(request.getGender())
                .isActive(true)
                .build();

        Customer saved = customerRepository.save(customer);

        // Tạo loyalty account mặc định (BRONZE, 0 điểm)
        LoyaltyAccount loyalty = LoyaltyAccount.builder()
                .customer(saved)
                .points(0)
                .tier(LoyaltyTier.BRONZE)
                .totalSpent(BigDecimal.ZERO)
                .build();
        loyaltyAccountRepository.save(loyalty);

        log.info("[CREATE CUSTOMER] id={}, name={}", saved.getId(), saved.getFullName());
        return toCustomerResponse(saved, loyalty);
    }

    /**
     * Lấy thông tin chi tiết hồ sơ khách hàng theo ID.
     */
    @Override
    public CustomerResponse getCustomerById(Long id) {
        Customer customer = findCustomer(id);
        LoyaltyAccount loyalty = loyaltyAccountRepository.findByCustomerId(id).orElse(null);
        return toCustomerResponse(customer, loyalty);
    }

    /**
     * Cập nhật thông tin khách hàng và đồng bộ với bảng User (nếu có).
     */
    @Override
    @Transactional
    public CustomerResponse updateCustomer(Long id, UpdateCustomerRequest request) {
        Customer customer = findCustomer(id);

        // Validate email không trùng
        if (request.getEmail() != null && !request.getEmail().equals(customer.getEmail())) {
            if (customerRepository.existsByEmail(request.getEmail())) {
                throw new BadRequestException("Email đã được sử dụng ở hồ sơ khách hàng khác");
            }
            // Nếu customer này có tài khoản User, phải check xem email mới có bị trùng ở bảng User không
            if (customer.getUser() != null && userRepository.existsByEmail(request.getEmail())) {
                throw new BadRequestException("Email này đã được dùng cho một tài khoản đăng nhập khác");
            }
        }

        // Validate phone không trùng
        if (request.getPhone() != null && !request.getPhone().equals(customer.getPhone())) {
            if (customerRepository.existsByPhone(request.getPhone())) {
                throw new BadRequestException("Số điện thoại đã được sử dụng ở hồ sơ khách hàng khác");
            }
        }

        //Cập nhật thông tin và ĐỒNG BỘ sang User
        if (request.getFullName() != null) {
            customer.setFullName(request.getFullName());
            if (customer.getUser() != null) customer.getUser().setFullName(request.getFullName());
        }

        if (request.getEmail() != null) {
            customer.setEmail(request.getEmail());
            if (customer.getUser() != null) customer.getUser().setEmail(request.getEmail());
        }

        if (request.getPhone() != null) {
            customer.setPhone(request.getPhone());
        }

        if (request.getAddress()     != null) customer.setAddress(request.getAddress());
//        if (request.getDateOfBirth() != null) customer.setDateOfBirth(request.getDateOfBirth());
//        if (request.getGender()      != null) customer.setGender(request.getGender());

        Customer saved = customerRepository.save(customer);
        LoyaltyAccount loyalty = loyaltyAccountRepository.findByCustomerId(id).orElse(null);

        log.info("[UPDATE CUSTOMER] id={}", id);
        return toCustomerResponse(saved, loyalty);
    }

    /**
     * Tìm kiếm và lọc danh sách khách hàng.
     */
    @Override
    public Page<CustomerResponse> searchCustomers(
            String keyword,
            LoyaltyTier tier,
            Long segmentId,
            boolean withoutTier,
            boolean withoutSegment,
            Pageable pageable) {

        return customerRepository
                .searchCustomers(keyword, tier, segmentId, withoutTier, withoutSegment, pageable)
                .map(c -> {
                    LoyaltyAccount loyalty = loyaltyAccountRepository.findByCustomerId(c.getId()).orElse(null);
                    return toCustomerResponse(c, loyalty);
                });
    }

    /**
     * Tìm kiếm khách hàng có ROLE_USER (loại bỏ admin/manager/staff).
     */
    @Override
    public Page<CustomerResponse> searchRoleUsers(
            String keyword,
            LoyaltyTier tier,
            Long segmentId,
            boolean withoutTier,
            boolean withoutSegment,
            Pageable pageable) {

        return customerRepository
                .searchRoleUsers(keyword, tier, segmentId, withoutTier, withoutSegment, pageable)
                .map(c -> {
                    LoyaltyAccount loyalty = loyaltyAccountRepository.findByCustomerId(c.getId()).orElse(null);
                    return toCustomerResponse(c, loyalty);
                });
    }


    // ========================================================================
    // 2. ORDER MANAGEMENT
    // ========================================================================

    /**
     * Lấy lịch sử đơn hàng của một khách hàng cụ thể (thường dành cho Admin/Staff).
     */
    @Override
    public Page<OrderResponse> getOrderHistory(Long customerId, OrderStatus status, Pageable pageable) {
        // Kiểm tra customer tồn tại
        findCustomer(customerId);

        Page<CustomerOrder> orders = (status != null)
                ? orderRepository.findByCustomerIdAndStatusOrderByCreatedAtDesc(customerId, status, pageable)
                : orderRepository.findByCustomerIdOrderByCreatedAtDesc(customerId, pageable);

        return orders.map(this::toOrderResponse);
    }

    /**
     * Lấy lịch sử đơn hàng của chính khách hàng đang đăng nhập.
     */
    @Override
    public Page<OrderResponse> getMyOrderHistory(String email, OrderStatus status, Pageable pageable) {

        Customer customer = customerRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", "email", email));

        Page<CustomerOrder> orders = (status != null)
                ? orderRepository.findByCustomerIdAndStatusOrderByCreatedAtDesc(customer.getId(), status, pageable)
                : orderRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getId(), pageable);

        return orders.map(this::toOrderResponse);
    }

    /**
     * Lấy chi tiết một đơn hàng của khách hàng.
     */
    @Override
    public OrderResponse getOrderDetail(Long customerId, Long orderId) {

        CustomerOrder order = orderRepository
                .findByIdAndCustomerId(orderId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", orderId));

        return toOrderResponse(order);
    }

    /**
     * Khách hàng tự hủy đơn hàng (chỉ áp dụng khi đơn đang chờ xác nhận).
     */
    @Override
    @Transactional
    public OrderResponse cancelMyOrder(Long orderId, String email) {

        CustomerOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", orderId));

        // Kiểm tra đơn có thuộc về customer đang đăng nhập không
        if (!order.getCustomer().getEmail().equals(email)) {
            throw new BadRequestException("Bạn không có quyền hủy đơn hàng này");
        }

        // Chỉ cho hủy khi đơn đang chờ xác nhận
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BadRequestException("Chỉ có thể hủy đơn khi đang chờ xác nhận");
        }

        order.setStatus(OrderStatus.CANCELLED);

        CustomerOrder saved = orderRepository.save(order);

        log.info("[CANCEL ORDER] orderId={}, customerEmail={}", orderId, email);

        return toOrderResponse(saved);
    }

    /**
     * Cập nhật trạng thái đơn hàng (dành cho Admin/Staff).
     */
    @Override
    @Transactional
    public OrderResponse updateOrderStatus(Long orderId, UpdateOrderStatusRequest request) {

        CustomerOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", orderId));

        // Không cho update nếu order đã hoàn thành hoặc đã hủy
        if(order.getStatus() == OrderStatus.COMPLETED ||
                order.getStatus() == OrderStatus.CANCELLED){
            throw new BadRequestException("Đơn hàng đã hoàn thành hoặc bị hủy, không thể thay đổi trạng thái");
        }

        order.setStatus(request.getStatus());

        CustomerOrder saved = orderRepository.save(order);

        log.info("[UPDATE ORDER STATUS] orderId={}, status={}", orderId, request.getStatus());

        return toOrderResponse(saved);
    }


    // ========================================================================
    // 3. LOYALTY MANAGEMENT
    // ========================================================================

    /**
     * Lấy thông tin điểm và hạng thành viên của khách hàng qua ID.
     */
    @Override
    public LoyaltyResponse getLoyalty(Long customerId) {
        findCustomer(customerId);

        LoyaltyAccount loyalty = loyaltyAccountRepository.findByCustomerId(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("LoyaltyAccount", "customerId", customerId));

        return toLoyaltyResponse(loyalty);
    }

    @Override
    @Transactional
    public LoyaltyResponse updateLoyaltyTier(Long customerId, LoyaltyTier tier) {
        if (tier == null) {
            throw new BadRequestException("Loyalty tier is required");
        }

        findCustomer(customerId);

        LoyaltyAccount loyalty = loyaltyAccountRepository.findByCustomerId(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("LoyaltyAccount", "customerId", customerId));

        loyalty.setTier(tier);
        LoyaltyAccount saved = loyaltyAccountRepository.save(loyalty);
        return toLoyaltyResponse(saved);
    }

    /**
     * Lấy thông tin điểm và hạng thành viên của chính khách hàng đang đăng nhập.
     */
    @Override
    public LoyaltyResponse getMyLoyalty(String email) {

        Customer customer = customerRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", "email", email));

        LoyaltyAccount loyalty = loyaltyAccountRepository.findByCustomerId(customer.getId())
                .orElseThrow(() -> new ResourceNotFoundException("LoyaltyAccount", "customerId", customer.getId()));

        return toLoyaltyResponse(loyalty);
    }

    // ========================================================================
    // 4. SEGMENT MANAGEMENT
    // ========================================================================

    /**
     * Lấy danh sách tất cả các phân khúc khách hàng (Segments).
     */
    @Override
    public Page<SegmentResponse> getAllSegments(Pageable pageable) {
        return segmentRepository.findAll(pageable).map(this::toSegmentResponse);
    }

    /**
     * Tạo mới một phân khúc khách hàng.
     */
    @Override
    @Transactional
    public SegmentResponse createSegment(SegmentRequest request) {
        if (segmentRepository.existsByName(request.getName())) {
            throw new BadRequestException("Segment đã tồn tại: " + request.getName());
        }
        if (request.getType() == SegmentType.AUTO && request.getLoyaltyTier() == null) {
            throw new BadRequestException("Segment AUTO phải chọn Loyalty Tier");
        }
        if (request.getType() == SegmentType.AUTO &&
                segmentRepository.existsByLoyaltyTier(request.getLoyaltyTier())) {
            throw new BadRequestException("Tier này đã có AUTO segment");
        }

        Segment segment = Segment.builder()
                .name(request.getName())
                .description(request.getDescription())
                .type(request.getType())
                .loyaltyTier(request.getLoyaltyTier())
                .build();

        return toSegmentResponse(segmentRepository.save(segment));
    }

    /**
     * Cập nhật thông tin của một phân khúc khách hàng.
     */
    @Override
    @Transactional
    public SegmentResponse updateSegment(Long id, SegmentRequest request) {
        Segment segment = findSegment(id);

        if (!segment.getName().equals(request.getName()) && segmentRepository.existsByName(request.getName())) {
            throw new BadRequestException("Tên segment đã tồn tại: " + request.getName());
        }
        if (request.getType() == SegmentType.AUTO && request.getLoyaltyTier() == null) {
            throw new BadRequestException("Segment AUTO phải chọn Loyalty Tier");
        }

        segment.setName(request.getName());
        segment.setDescription(request.getDescription());
        segment.setType(request.getType());
        segment.setLoyaltyTier(request.getLoyaltyTier());

        return toSegmentResponse(segmentRepository.save(segment));
    }

    /**
     * Xóa một phân khúc khách hàng.
     */
    @Override
    @Transactional
    public void deleteSegment(Long id) {

        Segment segment = segmentRepository.findById(id)
                .orElseThrow(() -> new BadRequestException("Segment không tồn tại"));

        if (segment.getType() == SegmentType.AUTO) {
            throw new BadRequestException("Không thể xóa AUTO segment");
        } if (segment.getCustomers() != null && !segment.getCustomers().isEmpty()) {
            throw new BadRequestException("Segment đang có customer, không thể xóa");
        }

        segmentRepository.delete(segment);
    }

    /**
     * Thêm danh sách khách hàng vào một phân khúc thủ công (MANUAL).
     */
    @Override
    @Transactional
    public void assignCustomersToSegment(Long segmentId, AssignSegmentRequest request) {
        Segment segment = findSegment(segmentId);
        if (segment.getType() == SegmentType.AUTO) {
            throw new BadRequestException("Segment AUTO không thể gán thủ công");
        }

        for (Long customerId : request.getCustomerIds()) {
            Customer customer = findCustomer(customerId);

            if (!customer.getSegments().contains(segment)) {
                customer.getSegments().add(segment);
            }
            customerRepository.save(customer);
        }

        log.info("[ASSIGN SEGMENT] segmentId={}, customers={}", segmentId, request.getCustomerIds());
    }

    /**
     * Loại bỏ danh sách khách hàng khỏi một phân khúc.
     */
    @Override
    @Transactional
    public void removeCustomersFromSegment(Long segmentId, AssignSegmentRequest request) {
        Segment segment = findSegment(segmentId);

        for (Long customerId : request.getCustomerIds()) {
            Customer customer = findCustomer(customerId);
            if (customer.getSegments().contains(segment)) {
                customer.getSegments().remove(segment);
            }
            customerRepository.save(customer);
        }
    }

    /**
     * Lấy danh sách khách hàng thuộc một phân khúc cụ thể.
     */
    @Override
    public Page<CustomerResponse> getCustomersBySegment(Long segmentId, Pageable pageable) {

        Segment segment = findSegment(segmentId);

        Page<Customer> customers;

        // AUTO segment -> lấy theo loyalty tier
        if (segment.getType() == SegmentType.AUTO && segment.getLoyaltyTier() != null) {

            customers = customerRepository.findByLoyaltyTier(segment.getLoyaltyTier(), pageable);
        }
        // MANUAL segment -> lấy theo bảng segment
        else {
            customers = segmentRepository.findCustomersBySegmentId(segmentId, pageable);

        }

        return customers.map(c -> {
            LoyaltyAccount loyalty = loyaltyAccountRepository
                    .findByCustomerId(c.getId())
                    .orElse(null);

            return toCustomerResponse(c, loyalty);
        });
    }


    // ========================================================================
    // 5. PRIVATE HELPERS
    // ========================================================================

    /**
     * Tìm khách hàng qua ID, throw exception nếu không tồn tại.
     */
    private Customer findCustomer(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer", "id", id));
    }

    /**
     * Tìm phân khúc qua ID, throw exception nếu không tồn tại.
     */
    private Segment findSegment(Long id) {
        return segmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Segment", "id", id));
    }

    /**
     * Map từ entity Customer sang CustomerResponse.
     */
    private CustomerResponse toCustomerResponse(Customer customer, LoyaltyAccount loyalty) {

        Set<String> segmentNames = new HashSet<>();

        // MANUAL segments
        if (customer.getSegments() != null) {
            customer.getSegments().forEach(s -> segmentNames.add(s.getName()));
        }

        // AUTO segments
        if (loyalty != null && loyalty.getTier() != null) {
            List<Segment> autoSegments =
                segmentRepository.findByLoyaltyTier(loyalty.getTier());

            autoSegments.forEach(s -> segmentNames.add(s.getName()));
        }

        // loyalty response
        LoyaltyResponse loyaltyResponse = null;

        if (loyalty != null) {
            LoyaltyTier tier = loyalty.getTier();
            loyaltyResponse = LoyaltyResponse.builder()
                    .points(loyalty.getPoints())
                .tier(tier)
                .tierDisplayName(tier != null ? tier.getDisplayName() : null)
                    .build();
        }

        return CustomerResponse.builder()
                .id(customer.getId())
                .fullName(customer.getFullName())
                .email(customer.getEmail())
                .phone(customer.getPhone())
                .address(customer.getAddress())
                .isActive(customer.getIsActive())
                .loyalty(loyaltyResponse)
                .segments(segmentNames)
                .createdAt(customer.getCreatedAt())
                .updatedAt(customer.getUpdatedAt())
                .build();
    }

    /**
     * Map từ entity LoyaltyAccount sang LoyaltyResponse.
     */
    private LoyaltyResponse toLoyaltyResponse(LoyaltyAccount la) {
        LoyaltyTier tier = la.getTier();
        LoyaltyTier[] tiers = LoyaltyTier.values();
        int nextTierIndex = tier.ordinal() + 1;
        int pointsToNext = (nextTierIndex < tiers.length)
                ? tiers[nextTierIndex].getMinPoints() - la.getPoints()
                : 0; // đã đạt tier cao nhất

        return LoyaltyResponse.builder()
            .loyaltyId(la.getId())
            .customerId(la.getCustomer() != null ? la.getCustomer().getId() : null)
                .points(la.getPoints())
                .tier(tier)
                .tierDisplayName(tier.getDisplayName())
                .discountPercent(tier.getDiscountPercent())
                .totalSpent(la.getTotalSpent())
                .pointsToNextTier(Math.max(pointsToNext, 0))
                .build();
    }

    /**
     * Map từ entity CustomerOrder sang OrderResponse.
     */
    private OrderResponse toOrderResponse(CustomerOrder o) {

        Customer c = o.getCustomer();

        return OrderResponse.builder()
                .id(o.getId())
                .orderCode(o.getOrderCode())

                // CUSTOMER
                .customerId(c != null ? c.getId() : null)
                .customerName(c != null ? c.getFullName() : null)
                .customerEmail(c != null ? c.getEmail() : null)
                .customerPhone(c != null ? c.getPhone() : null)
                .customerAddress(c != null ? c.getAddress() : null)

                // LOYALTY
                .loyaltyTier(
                        c != null && c.getLoyaltyAccount() != null
                                ? c.getLoyaltyAccount().getTier()
                                : null
                )

                // SEGMENT
                .segmentName(
                        c != null
                                ? c.getSegments()
                                .stream()
                                .map(Segment::getName)
                                .toList()
                                : List.of()
                )

                .status(o.getStatus())
                .totalAmount(o.getTotalAmount())
                .note(o.getNote())
                .createdAt(o.getCreatedAt())

                .items(o.getItems().stream().map(item ->
                        OrderResponse.OrderItemResponse.builder()
                                .productName(item.getProductName())
                                .quantity(item.getQuantity())
                                .unitPrice(item.getUnitPrice())
                                .subTotal(item.getSubTotal())
                                .build()
                ).toList())

                .build();
    }

    /**
     * Map từ entity Segment sang SegmentResponse.
     */
    private SegmentResponse toSegmentResponse(Segment s) {
        long count = (s.getType() == SegmentType.AUTO && s.getLoyaltyTier() != null)
                ? customerRepository.countByTier(s.getLoyaltyTier())
                : (s.getCustomers() != null ? s.getCustomers().size() : 0);

        return SegmentResponse.builder()
                .id(s.getId())
                .name(s.getName())
                .description(s.getDescription())
                .type(s.getType())
                .loyaltyTier(s.getLoyaltyTier())
                .customerCount(count)
                .createdAt(s.getCreatedAt())
                .build();
    }
}