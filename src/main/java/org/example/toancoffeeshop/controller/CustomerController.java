package org.example.toancoffeeshop.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.dto.request.*;
import org.example.toancoffeeshop.dto.response.*;
import org.example.toancoffeeshop.enums.LoyaltyTier;
import org.example.toancoffeeshop.enums.OrderStatus;
import org.example.toancoffeeshop.service.CustomerService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customers")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerService customerService;

    // =========================================================
    // PROFILE
    // =========================================================

    /** Create new customer account */
    @PostMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<ApiResponse<CustomerResponse>> createCustomer(
            @Valid @RequestBody CreateCustomerRequest request) {

        CustomerResponse response = customerService.createCustomer(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo customer thành công", response));
    }

    /** Get customer profile by id */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<ApiResponse<CustomerResponse>> getCustomer(@PathVariable Long id) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Thông tin customer",
                        customerService.getCustomerById(id)
                )
        );
    }

    /** Update customer profile */
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<ApiResponse<CustomerResponse>> updateCustomer(
            @PathVariable Long id,
            @Valid @RequestBody UpdateCustomerRequest request) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật thành công",
                        customerService.updateCustomer(id, request)
                )
        );
    }

    // =========================================================
    // CUSTOMER SELF - ORDER HISTORY
    // =========================================================

    /** Customer xem lịch sử đơn hàng của chính mình */
    @GetMapping("/me/orders")
    @PreAuthorize("hasAnyAuthority('ROLE_CUSTOMER','ROLE_USER')")
    public ResponseEntity<ApiResponse<Page<OrderResponse>>> getMyOrders(
            @RequestParam(required = false) OrderStatus status,
            @PageableDefault(size = 10) Pageable pageable,
            Authentication authentication) {

        String email = authentication.getName();

        Page<OrderResponse> orders =
                customerService.getMyOrderHistory(email, status, pageable);

        return ResponseEntity.ok(
                ApiResponse.success("Lịch sử đơn hàng của bạn", orders)
        );
    }

    /** Customer hủy đơn hàng của mình */
    @PutMapping("/me/orders/{orderId}/cancel")
    @PreAuthorize("hasAnyAuthority('ROLE_CUSTOMER','ROLE_USER')")
    public ResponseEntity<ApiResponse<OrderResponse>> cancelMyOrder(
            @PathVariable Long orderId,
            Authentication authentication) {

        String email = authentication.getName();

        OrderResponse response =
                customerService.cancelMyOrder(orderId, email);

        return ResponseEntity.ok(
                ApiResponse.success("Hủy đơn hàng thành công", response)
        );
    }

    // =========================================================
    // SEARCH & FILTER
    // =========================================================

    /** Search & filter customers */
    @GetMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<ApiResponse<Page<CustomerResponse>>> searchCustomers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) LoyaltyTier tier,
            @RequestParam(required = false) Long segmentId,
            @RequestParam(defaultValue = "false") boolean withoutTier,
            @RequestParam(defaultValue = "false") boolean withoutSegment,
            @PageableDefault(
                    size = 10,
                    sort = "createdAt",
                    direction = Sort.Direction.DESC
            ) Pageable pageable) {

        Page<CustomerResponse> result =
                customerService.searchCustomers(
                        keyword,
                        tier,
                        segmentId,
                        withoutTier,
                        withoutSegment,
                        pageable
                );

        return ResponseEntity.ok(
                ApiResponse.success("Danh sách customer", result)
        );
    }

    @GetMapping("/role-users")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<ApiResponse<Page<CustomerResponse>>> searchRoleUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) LoyaltyTier tier,
            @RequestParam(required = false) Long segmentId,
            @RequestParam(defaultValue = "false") boolean withoutTier,
            @RequestParam(defaultValue = "false") boolean withoutSegment,
            @PageableDefault(
                    size = 10,
                    sort = "createdAt",
                    direction = Sort.Direction.DESC
            ) Pageable pageable) {

        Page<CustomerResponse> result =
                customerService.searchRoleUsers(
                        keyword,
                        tier,
                        segmentId,
                        withoutTier,
                        withoutSegment,
                        pageable
                );

        return ResponseEntity.ok(
                ApiResponse.success("Danh sách khách hàng (ROLE_USER)", result)
        );
    }

    // =========================================================
    // ORDER HISTORY
    // =========================================================

    /** Admin/Staff xem lịch sử đơn hàng của customer */
    @GetMapping("/{id}/orders")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<ApiResponse<Page<OrderResponse>>> getOrderHistory(
            @PathVariable Long id,
            @RequestParam(required = false) OrderStatus status,
            @PageableDefault(size = 10) Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lịch sử đơn hàng",
                        customerService.getOrderHistory(id, status, pageable)
                )
        );
    }

    /** Get chi tiết đơn hàng */
    @GetMapping("/{id}/orders/{orderId}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<ApiResponse<OrderResponse>> getOrderDetail(
            @PathVariable Long id,
            @PathVariable Long orderId) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Chi tiết đơn hàng",
                        customerService.getOrderDetail(id, orderId)
                )
        );
    }

    /** Update trạng thái đơn hàng */
    @PutMapping("/{orderId}/status")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<ApiResponse<OrderResponse>> updateOrderStatus(
            @PathVariable Long orderId,
            @Valid @RequestBody UpdateOrderStatusRequest request) {

        OrderResponse response =
                customerService.updateOrderStatus(orderId, request);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật trạng thái đơn hàng thành công",
                        response
                )
        );
    }

    // =========================================================
    // LOYALTY
    // =========================================================

    /** Get loyalty info của customer */
    @GetMapping("/{id}/loyalty")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<ApiResponse<LoyaltyResponse>> getLoyalty(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Thông tin loyalty",
                        customerService.getLoyalty(id)
                )
        );
    }

    /** Customer tự xem loyalty của mình */
    @GetMapping("/me/loyalty")
    @PreAuthorize("hasAnyAuthority('ROLE_CUSTOMER','ROLE_USER')")
    public ResponseEntity<ApiResponse<LoyaltyResponse>> getMyLoyalty(
            Authentication authentication) {

        String email = authentication.getName();

        LoyaltyResponse loyalty =
                customerService.getMyLoyalty(email);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Thông tin loyalty của bạn",
                        loyalty
                )
        );
    }

    // =========================================================
    // SEGMENT
    // =========================================================

    /** Get danh sách segments */
    @GetMapping("/segments")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<ApiResponse<Page<SegmentResponse>>> getAllSegments(
            @PageableDefault(size = 20) Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Danh sách segments",
                        customerService.getAllSegments(pageable)
                )
        );
    }

    /** Create segment */
    @PostMapping("/segments")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<ApiResponse<SegmentResponse>> createSegment(
            @Valid @RequestBody SegmentRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Tạo segment thành công",
                        customerService.createSegment(request)
                ));
    }

    /** Update segment */
    @PutMapping("/segments/{segmentId}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<ApiResponse<SegmentResponse>> updateSegment(
            @PathVariable Long segmentId,
            @Valid @RequestBody SegmentRequest request) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật segment thành công",
                        customerService.updateSegment(segmentId, request)
                )
        );
    }

    /** Delete segment */
    @DeleteMapping("/segments/{segmentId}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteSegment(
            @PathVariable Long segmentId) {

        customerService.deleteSegment(segmentId);

        return ResponseEntity.ok(
                ApiResponse.success("Xóa segment thành công")
        );
    }

    /** Get customers thuộc 1 segment */
    @GetMapping("/segments/{segmentId}/customers")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<ApiResponse<Page<CustomerResponse>>> getCustomersBySegment(
            @PathVariable Long segmentId,
            @PageableDefault(size = 10) Pageable pageable) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Danh sách customer trong segment",
                        customerService.getCustomersBySegment(segmentId, pageable)
                )
        );
    }

    /** Assign customers vào segment MANUAL */
    @PostMapping("/segments/{segmentId}/assign")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> assignCustomers(
            @PathVariable Long segmentId,
            @Valid @RequestBody AssignSegmentRequest request) {

        customerService.assignCustomersToSegment(segmentId, request);

        return ResponseEntity.ok(
                ApiResponse.success("Gán customer vào segment thành công")
        );
    }

    /** Remove customers khỏi segment MANUAL */
    @PostMapping("/segments/{segmentId}/remove")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<ApiResponse<Void>> removeCustomers(
            @PathVariable Long segmentId,
            @Valid @RequestBody AssignSegmentRequest request) {

        customerService.removeCustomersFromSegment(segmentId, request);

        return ResponseEntity.ok(
                ApiResponse.success("Gỡ customer khỏi segment thành công")
        );
    }

}